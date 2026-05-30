import { z } from "zod";
import type { SalaryComponentCalculation, SalaryComponentType } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const componentTypes = ["EARNING", "DEDUCTION"] as const;
export const calculationModes = ["FIXED", "PERCENT_BASIC", "PERCENT_GROSS"] as const;

export const componentCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(40),
  type: z.enum(componentTypes),
  calculation: z.enum(calculationModes).default("FIXED"),
  // For FIXED, this is rupees (we convert to paise). For PERCENT_*, this is percent (×100 to basis points).
  valueRupeesOrPercent: z.coerce.number().min(0).max(1_000_000),
  taxable: z.boolean().default(true),
  description: z.string().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(100),
  active: z.boolean().default(true),
});

export type ComponentCreateInput = z.infer<typeof componentCreateSchema>;

function valueToStored(input: ComponentCreateInput) {
  return input.calculation === "FIXED"
    ? Math.round(input.valueRupeesOrPercent * 100)
    : Math.round(input.valueRupeesOrPercent * 100); // basis points
}

export async function listComponents() {
  return db.salaryComponent.findMany({
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
}

export async function listComponentsByType(type: SalaryComponentType) {
  return db.salaryComponent.findMany({
    where: { type, active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

export async function getComponent(id: string) {
  return db.salaryComponent.findUnique({ where: { id } });
}

export async function createComponent(input: ComponentCreateInput) {
  const created = await db.salaryComponent.create({
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      type: input.type as SalaryComponentType,
      calculation: input.calculation as SalaryComponentCalculation,
      value: valueToStored(input),
      taxable: input.taxable,
      description: input.description ?? null,
      sortOrder: input.sortOrder,
      active: input.active,
    },
  });
  await recordAudit({
    action: "salary_component.create",
    entity: "SalaryComponent",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateComponent(id: string, input: ComponentCreateInput) {
  const before = await db.salaryComponent.findUnique({ where: { id } });
  if (!before) throw new Error("Component not found");
  const updated = await db.salaryComponent.update({
    where: { id },
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      type: input.type as SalaryComponentType,
      calculation: input.calculation as SalaryComponentCalculation,
      value: valueToStored(input),
      taxable: input.taxable,
      description: input.description ?? null,
      sortOrder: input.sortOrder,
      active: input.active,
    },
  });
  await recordAudit({
    action: "salary_component.update",
    entity: "SalaryComponent",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteComponent(id: string) {
  const before = await db.salaryComponent.findUnique({ where: { id } });
  if (!before) return;
  await db.salaryComponent.delete({ where: { id } });
  await recordAudit({
    action: "salary_component.delete",
    entity: "SalaryComponent",
    entityId: id,
    before,
  });
}

export function formatComponentValue(c: { calculation: string; value: number }) {
  if (c.calculation === "FIXED") {
    return `₹${(c.value / 100).toLocaleString("en-IN")}`;
  }
  return `${(c.value / 100).toFixed(2)}%`;
}
