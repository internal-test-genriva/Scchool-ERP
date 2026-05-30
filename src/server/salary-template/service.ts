import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const templateCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(40),
  description: z.string().max(500).optional().nullable(),
  active: z.boolean().default(true),
});

export type TemplateCreateInput = z.infer<typeof templateCreateSchema>;

export async function listTemplates() {
  return db.salaryTemplate.findMany({
    include: {
      components: { include: { component: true } },
      _count: { select: { staff: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getTemplate(id: string) {
  return db.salaryTemplate.findUnique({
    where: { id },
    include: {
      components: { include: { component: true } },
      staff: {
        select: {
          id: true,
          employeeNo: true,
          firstName: true,
          lastName: true,
          designation: true,
        },
      },
    },
  });
}

export async function createTemplate(input: TemplateCreateInput) {
  const created = await db.salaryTemplate.create({
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      description: input.description ?? null,
      active: input.active,
    },
  });
  await recordAudit({
    action: "salary_template.create",
    entity: "SalaryTemplate",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateTemplate(id: string, input: TemplateCreateInput) {
  const before = await db.salaryTemplate.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.salaryTemplate.update({
    where: { id },
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      description: input.description ?? null,
      active: input.active,
    },
  });
  await recordAudit({
    action: "salary_template.update",
    entity: "SalaryTemplate",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteTemplate(id: string) {
  const before = await db.salaryTemplate.findUnique({ where: { id } });
  if (!before) return;
  await db.salaryTemplate.delete({ where: { id } });
  await recordAudit({
    action: "salary_template.delete",
    entity: "SalaryTemplate",
    entityId: id,
    before,
  });
}

// ─── Template components (add / remove / override) ───────────────────────

export async function addTemplateComponent(
  templateId: string,
  componentId: string,
  valueRupeesOrPercent?: number,
) {
  // valueOverride uses the same encoding as SalaryComponent.value
  const component = await db.salaryComponent.findUnique({ where: { id: componentId } });
  if (!component) throw new Error("Component not found");
  const valueOverride =
    valueRupeesOrPercent != null
      ? component.calculation === "FIXED"
        ? Math.round(valueRupeesOrPercent * 100)
        : Math.round(valueRupeesOrPercent * 100)
      : null;
  const created = await db.salaryTemplateComponent.upsert({
    where: { templateId_componentId: { templateId, componentId } },
    update: { valueOverride },
    create: { templateId, componentId, valueOverride },
  });
  await recordAudit({
    action: "salary_template.add_component",
    entity: "SalaryTemplateComponent",
    entityId: created.id,
    after: { templateId, componentId, valueOverride },
  });
  return created;
}

export async function removeTemplateComponent(templateId: string, componentId: string) {
  await db.salaryTemplateComponent.deleteMany({ where: { templateId, componentId } });
  await recordAudit({
    action: "salary_template.remove_component",
    entity: "SalaryTemplateComponent",
    after: { templateId, componentId },
  });
}

// ─── Apply template to staff (sets templateId on each) ───────────────────

export async function applyTemplateToStaff(templateId: string, staffIds: string[]) {
  if (staffIds.length === 0) return { count: 0 };
  const r = await db.staff.updateMany({
    where: { id: { in: staffIds } },
    data: { salaryTemplateId: templateId },
  });
  await recordAudit({
    action: "salary_template.apply",
    entity: "SalaryTemplate",
    entityId: templateId,
    after: { staffIds, count: r.count },
  });
  return { count: r.count };
}
