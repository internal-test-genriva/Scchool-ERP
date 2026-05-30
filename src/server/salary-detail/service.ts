import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { listActiveStatutory, computeDeduction } from "@/server/statutory-deduction/service";

export const upsertOverrideSchema = z.object({
  staffId: z.string().min(1),
  componentId: z.string().min(1),
  valueRupeesOrPercent: z.coerce.number().min(0).max(10_000_000),
});

export type UpsertOverrideInput = z.infer<typeof upsertOverrideSchema>;

export async function listAllStaffWithSalary() {
  return db.staff.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      employeeNo: true,
      firstName: true,
      lastName: true,
      designation: true,
      basicSalaryPaise: true,
      hraPaise: true,
      allowancesPaise: true,
      photoUrl: true,
      salaryTemplate: { select: { id: true, name: true, code: true } },
      department: { select: { name: true } },
    },
    orderBy: { firstName: "asc" },
  });
}

export async function getStaffSalaryDetail(staffId: string) {
  const staff = await db.staff.findUnique({
    where: { id: staffId },
    include: {
      salaryTemplate: {
        include: { components: { include: { component: true } } },
      },
      salaryComponents: { include: { component: true } },
      department: true,
    },
  });
  if (!staff) return null;

  // Build the effective component list:
  // 1. Components from the template (if any)
  // 2. Per-staff overrides REPLACE template's value for the same component
  // 3. Per-staff overrides for components NOT in the template are added on top
  const templateMap = new Map<string, { component: typeof staff.salaryComponents[number]["component"]; value: number }>();
  if (staff.salaryTemplate) {
    for (const tc of staff.salaryTemplate.components) {
      templateMap.set(tc.componentId, {
        component: tc.component,
        value: tc.valueOverride ?? tc.component.value,
      });
    }
  }

  for (const sc of staff.salaryComponents) {
    templateMap.set(sc.componentId, { component: sc.component, value: sc.value });
  }

  const effective = [...templateMap.values()].sort(
    (a, b) => a.component.sortOrder - b.component.sortOrder,
  );

  // -------------------------------------------------------------------
  // Gross / earnings calculation — single source of truth.
  //
  // Components win when present; legacy Staff.basicSalaryPaise / hraPaise /
  // allowancesPaise are a fallback ONLY when no earning components are
  // configured. The previous code seeded earningsTotal with legacyGrossPaise
  // and then added components on top, double-counting any staff that had
  // both legacy columns AND a "Basic" component configured.
  //
  // PERCENT_GROSS now accumulates against the running earningsTotal so
  // ordering via SalaryComponent.sortOrder gives predictable composition.
  // -------------------------------------------------------------------
  const basicPaise = staff.basicSalaryPaise;
  const hraLegacyPaise = staff.hraPaise;
  const allowancesLegacyPaise = staff.allowancesPaise;
  const legacyGrossPaise = basicPaise + hraLegacyPaise + allowancesLegacyPaise;

  const hasEarningComponents = effective.some((e) => e.component.type === "EARNING");

  let earningsTotal = 0;
  let deductionsTotal = 0;
  const lines: Array<{
    code: string;
    name: string;
    type: "EARNING" | "DEDUCTION";
    calculation: string;
    rawValue: number;
    computedPaise: number;
    source: "COMPONENT" | "LEGACY";
  }> = [];

  // Pass 1: synthesise legacy lines only when no earning components are configured.
  if (!hasEarningComponents) {
    if (basicPaise > 0) {
      earningsTotal += basicPaise;
      lines.push({ code: "BASIC", name: "Basic (legacy)", type: "EARNING", calculation: "FIXED",
        rawValue: basicPaise, computedPaise: basicPaise, source: "LEGACY" });
    }
    if (hraLegacyPaise > 0) {
      earningsTotal += hraLegacyPaise;
      lines.push({ code: "HRA", name: "HRA (legacy)", type: "EARNING", calculation: "FIXED",
        rawValue: hraLegacyPaise, computedPaise: hraLegacyPaise, source: "LEGACY" });
    }
    if (allowancesLegacyPaise > 0) {
      earningsTotal += allowancesLegacyPaise;
      lines.push({ code: "ALLOW", name: "Allowances (legacy)", type: "EARNING", calculation: "FIXED",
        rawValue: allowancesLegacyPaise, computedPaise: allowancesLegacyPaise, source: "LEGACY" });
    }
  }

  for (const e of effective) {
    const c = e.component;
    let computedPaise = 0;
    if (c.calculation === "FIXED") {
      computedPaise = e.value;
    } else if (c.calculation === "PERCENT_BASIC") {
      computedPaise = Math.round((basicPaise * e.value) / 10_000);
    } else if (c.calculation === "PERCENT_GROSS") {
      // Use earnings accumulated so far — not the legacy gross. Without this,
      // PERCENT_GROSS on a fully-componentised staff would compute against a
      // stale legacy figure that the components are supposed to replace.
      computedPaise = Math.round((earningsTotal * e.value) / 10_000);
    }
    if (c.type === "EARNING") earningsTotal += computedPaise;
    else deductionsTotal += computedPaise;
    lines.push({
      code: c.code,
      name: c.name,
      type: c.type,
      calculation: c.calculation,
      rawValue: e.value,
      computedPaise,
      source: "COMPONENT",
    });
  }
  // Keep legacyGrossPaise readable to legacy callers that haven't migrated yet.
  void legacyGrossPaise;

  // Statutory deductions
  const statutory = await listActiveStatutory();
  const statutoryLines: Array<{
    code: string;
    name: string;
    kind: string;
    employeePaise: number;
    employerPaise: number;
  }> = [];
  for (const s of statutory) {
    const employeePaise = computeDeduction(s, basicPaise, earningsTotal);
    const employerPaise = computeDeduction(
      { ...s, employeeRate: s.employerRate },
      basicPaise,
      earningsTotal,
    );
    if (employeePaise > 0 || employerPaise > 0) {
      statutoryLines.push({
        code: s.code,
        name: s.name,
        kind: s.kind,
        employeePaise,
        employerPaise,
      });
      deductionsTotal += employeePaise;
    }
  }

  return {
    staff,
    basicPaise,
    earningsTotalPaise: earningsTotal,
    deductionsTotalPaise: deductionsTotal,
    netPayPaise: Math.max(0, earningsTotal - deductionsTotal),
    lines,
    statutoryLines,
  };
}

export async function upsertStaffOverride(input: UpsertOverrideInput) {
  const component = await db.salaryComponent.findUnique({ where: { id: input.componentId } });
  if (!component) throw new Error("Component not found");
  const value =
    component.calculation === "FIXED"
      ? Math.round(input.valueRupeesOrPercent * 100)
      : Math.round(input.valueRupeesOrPercent * 100);

  const r = await db.staffSalaryComponent.upsert({
    where: { staffId_componentId: { staffId: input.staffId, componentId: input.componentId } },
    update: { value },
    create: { staffId: input.staffId, componentId: input.componentId, value },
  });
  await recordAudit({
    action: "staff_salary.upsert_override",
    entity: "StaffSalaryComponent",
    entityId: r.id,
    after: r,
  });
  return r;
}

export async function removeStaffOverride(staffId: string, componentId: string) {
  await db.staffSalaryComponent.deleteMany({ where: { staffId, componentId } });
  await recordAudit({
    action: "staff_salary.remove_override",
    entity: "StaffSalaryComponent",
    after: { staffId, componentId },
  });
}

export async function setStaffTemplate(staffId: string, templateId: string | null) {
  const before = await db.staff.findUnique({ where: { id: staffId }, select: { salaryTemplateId: true } });
  const updated = await db.staff.update({
    where: { id: staffId },
    data: { salaryTemplateId: templateId },
  });
  await recordAudit({
    action: "staff_salary.set_template",
    entity: "Staff",
    entityId: staffId,
    before,
    after: { salaryTemplateId: templateId },
  });
  return updated;
}
