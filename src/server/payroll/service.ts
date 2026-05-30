import { z } from "zod";
import type { PayrollStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import {
  getAttendanceSummaryForRange,
  workingDaysInMonth,
} from "@/server/staff-attendance/service";
import { unpaidLeaveDaysInMonth } from "@/server/leave-balance/service";
import { emiDueForMonth, recordRepayment } from "@/server/loan/service";
import {
  markApplied as markAdjApplied,
  pendingForMonth as pendingAdjustmentsForMonth,
} from "@/server/payroll-adjustment/service";
import { getStaffSalaryDetail } from "@/server/salary-detail/service";
import { getPayrollSettings, applyRounding } from "@/server/payroll-settings/service";
import { cached } from "@/lib/cache";

export const payrollStatusOptions = [
  "DRAFT",
  "APPROVED",
  "PAID",
  "CANCELLED",
] as const;

export const payrollGenerateSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});
export type PayrollGenerateInput = z.infer<typeof payrollGenerateSchema>;

async function _listPayrollsImpl(params: {
  year?: number;
  month?: number;
  status?: PayrollStatus;
  q?: string;
  departmentId?: string;
}) {
  const where: Prisma.PayrollWhereInput = {};
  if (params.year) where.year = params.year;
  if (params.month) where.month = params.month;
  if (params.status) where.status = params.status;
  // Compose staff filter once so departmentId + search can coexist.
  const staffWhere: Prisma.StaffWhereInput = {};
  if (params.departmentId) staffWhere.departmentId = params.departmentId;
  if (params.q) {
    staffWhere.OR = [
      { firstName: { contains: params.q, mode: "insensitive" } },
      { lastName: { contains: params.q, mode: "insensitive" } },
      { employeeNo: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (Object.keys(staffWhere).length > 0) where.staff = staffWhere;

  const rows = await db.payroll.findMany({
    where,
    orderBy: [{ year: "desc" }, { month: "desc" }, { staff: { firstName: "asc" } }],
    include: {
      staff: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeNo: true,
          designation: true,
          photoUrl: true,
          departmentId: true,
          department: { select: { id: true, name: true } },
        },
      },
    },
  });
  return rows;
}

// Cached payroll list (page key = filter args). Busted by payroll.generate +
// payroll.status changes + loan/adjustment writes (they alter Payroll rows).
export const listPayrolls = cached(
  ["payroll:list"],
  ["payroll:list", "payroll"],
  _listPayrollsImpl,
);

export async function listPayrollsForStaff(staffId: string) {
  return db.payroll.findMany({
    where: { staffId },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });
}

export async function getPayroll(id: string) {
  return db.payroll.findUnique({
    where: { id },
    include: {
      staff: {
        include: {
          department: true,
          user: { select: { email: true } },
        },
      },
    },
  });
}

/**
 * Generate payroll rows for every active staff member for the given month.
 *
 * Architectural notes — what the rewrite preserves and changes:
 *
 * Preserved:
 *   • Public signature.
 *   • Idempotency on (staffId, year, month) — never duplicates payslips.
 *   • Skip rule: only DRAFT rows are recalculated; APPROVED / PAID lock.
 *   • EMI integration: same emiDueForMonth + recordRepayment dance.
 *   • Adjustment integration: same pendingForMonth + markApplied dance.
 *
 * Changed:
 *   • Earnings now come from getStaffSalaryDetail() — uses v2 components
 *     when configured, otherwise falls back to legacy basic+hra+allowances.
 *     Either path produces ONE gross figure with no double-counting (the
 *     salary-detail service was fixed to stop seeding legacyGrossPaise on
 *     top of components in the same release).
 *   • Statutory deductions (PF/ESI/PT/TDS) now flow into the payslip via
 *     getStaffSalaryDetail's statutoryLines. Previously these were
 *     configurable in admin but never actually deducted.
 *   • PayrollSettings.lockDay refuses re-generation past the lock day of
 *     the CURRENT month being processed.
 *   • PayrollSettings.roundingMode + roundingPaise applied to netPaise.
 *   • Each staff's calculation is wrapped in db.$transaction so a mid-loop
 *     crash never leaves Payroll + LoanRepayment + Adjustment partially
 *     committed for that staff. Cross-staff isolation: a failure for one
 *     staff doesn't roll back the others (captured as errors[] in result).
 *   • Returns { created, updated, skipped, errors } so the action layer
 *     can surface per-staff failures to the admin.
 */
export async function generateMonthlyPayroll(input: PayrollGenerateInput) {
  const { year, month } = input;
  const monthZero = month - 1;

  const settings = await getPayrollSettings();

  // Lock-day enforcement applies only to the CURRENT month (regenerating a
  // closed prior month is always allowed — the natural workflow is "month
  // ends, then admin generates").
  const today = new Date();
  const todayY = today.getUTCFullYear();
  const todayM = today.getUTCMonth();
  if (todayY === year && todayM === monthZero && today.getUTCDate() > settings.lockDay) {
    throw new Error(
      `Payroll for ${year}-${String(month).padStart(2, "0")} is locked (today > lockDay ${settings.lockDay}). Adjust PayrollSettings.lockDay if you need to re-run.`,
    );
  }

  const workingDays = await workingDaysInMonth(year, monthZero);
  const start = new Date(Date.UTC(year, monthZero, 1));
  const end = new Date(Date.UTC(year, monthZero + 1, 0));

  const [staff, attendanceMap] = await Promise.all([
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true },
    }),
    getAttendanceSummaryForRange(start, end),
  ]);

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const errors: { staffId: string; reason: string }[] = [];

  for (const s of staff) {
    try {
      // Canonical earnings from salary-detail (v2 components ∪ legacy fallback).
      const detail = await getStaffSalaryDetail(s.id);
      if (!detail) {
        skipped++;
        continue;
      }

      const grossPaise = detail.earningsTotalPaise;
      const fixedDeductionsPaise = detail.deductionsTotalPaise; // statutory + component deductions

      const att = attendanceMap.get(s.id) ?? {
        present: 0, absent: 0, halfDay: 0, onLeave: 0, holiday: 0,
      };
      const unpaidDays = await unpaidLeaveDaysInMonth(s.id, year, monthZero);

      const presentEquivalent = att.present + att.halfDay * 0.5 + att.onLeave - unpaidDays;
      const noAttendanceYet = att.present + att.absent + att.halfDay + att.onLeave === 0;
      const effectiveDays = Math.max(
        0,
        noAttendanceYet ? workingDays - unpaidDays : presentEquivalent,
      );

      const perDay = workingDays > 0 ? grossPaise / workingDays : 0;
      const earnedPaise = Math.round(perDay * effectiveDays);
      const proRataDeduction = Math.max(0, grossPaise - earnedPaise);

      const emis = await emiDueForMonth(s.id, year, month);
      const emiPaise = emis.reduce((t, x) => t + x.emiPaise, 0);

      const adj = await pendingAdjustmentsForMonth(s.id, year, month);

      const deductionsPaise =
        proRataDeduction + fixedDeductionsPaise + emiPaise + adj.deductionPaise;
      const additionsPaise = adj.additionPaise;
      const rawNet =
        earnedPaise - fixedDeductionsPaise + additionsPaise - emiPaise - adj.deductionPaise;
      const netPaise = applyRounding(
        Math.max(0, rawNet),
        settings.roundingMode as "NEAREST" | "UP" | "DOWN",
        settings.roundingPaise,
      );

      // Pre-fetch existing row to decide create / update / skip.
      const existing = await db.payroll.findUnique({
        where: { staffId_year_month: { staffId: s.id, year, month } },
        select: { id: true, status: true },
      });
      if (existing && existing.status !== "DRAFT") {
        skipped++;
        continue;
      }

      // Per-staff atomic write: Payroll + EMI repayments + adjustment
      // markApplied all succeed or all roll back. Cross-staff isolation
      // is preserved (other staff's commits are not affected).
      const result = await db.$transaction(
        async (tx) => {
          let payrollId: string;
          let action: "created" | "updated";
          if (!existing) {
            const row = await tx.payroll.create({
              data: {
                staffId: s.id,
                year,
                month,
                basicPaise: detail.basicPaise,
                hraPaise: 0,
                allowancesPaise: Math.max(0, grossPaise - detail.basicPaise),
                deductionsPaise,
                netPaise,
                workingDays,
                presentDays: Math.round(effectiveDays),
                status: "DRAFT",
              },
            });
            payrollId = row.id;
            action = "created";
          } else {
            await tx.payroll.update({
              where: { id: existing.id },
              data: {
                basicPaise: detail.basicPaise,
                hraPaise: 0,
                allowancesPaise: Math.max(0, grossPaise - detail.basicPaise),
                deductionsPaise,
                netPaise,
                workingDays,
                presentDays: Math.round(effectiveDays),
              },
            });
            payrollId = existing.id;
            action = "updated";
          }

          for (const emi of emis) {
            await recordRepayment(emi.loanId, payrollId, year, month, emi.emiPaise);
          }
          if (adj.rows.length > 0) {
            await markAdjApplied(adj.rows.map((r) => r.id), payrollId);
          }

          return { action };
        },
        { timeout: 30_000, maxWait: 30_000 },
      );

      if (result.action === "created") created++;
      else updated++;
    } catch (err) {
      errors.push({
        staffId: s.id,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  await recordAudit({
    action: "payroll.generate_month",
    entity: "Payroll",
    after: { year, month, created, updated, skipped, errors },
  });

  return { created, updated, skipped, errors };
}

export async function setPayrollStatus(id: string, status: PayrollStatus) {
  const before = await db.payroll.findUnique({ where: { id } });
  if (!before) throw new Error("Payroll not found");
  const updated = await db.payroll.update({
    where: { id },
    data: {
      status,
      paidAt: status === "PAID" ? new Date() : null,
    },
  });
  await recordAudit({
    action: `payroll.status.${status.toLowerCase()}`,
    entity: "Payroll",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function payrollMonthSummary(year: number, month: number) {
  const rows = await db.payroll.findMany({
    where: { year, month },
    select: { status: true, netPaise: true },
  });
  let totalPaise = 0;
  let paidPaise = 0;
  let approvedCount = 0;
  let draftCount = 0;
  let paidCount = 0;
  for (const r of rows) {
    totalPaise += r.netPaise;
    if (r.status === "DRAFT") draftCount++;
    if (r.status === "APPROVED") approvedCount++;
    if (r.status === "PAID") {
      paidCount++;
      paidPaise += r.netPaise;
    }
  }
  return { totalPaise, paidPaise, draftCount, approvedCount, paidCount, count: rows.length };
}
