import { z } from "zod";
import type { StatutoryKind } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const statutoryKinds = ["PF", "ESI", "PT", "TDS", "OTHER"] as const;
export const appliesToOptions = ["BASIC", "GROSS"] as const;

export const statutoryCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(40),
  kind: z.enum(statutoryKinds),
  employeeRatePercent: z.coerce.number().min(0).max(100).default(0),
  employerRatePercent: z.coerce.number().min(0).max(100).default(0),
  ceilingRupees: z.coerce.number().min(0).max(10_000_000).optional().nullable(),
  thresholdRupees: z.coerce.number().min(0).max(10_000_000).optional().nullable(),
  appliesTo: z.enum(appliesToOptions).default("BASIC"),
  description: z.string().max(500).optional().nullable(),
  active: z.boolean().default(true),
});

export type StatutoryCreateInput = z.infer<typeof statutoryCreateSchema>;

export async function listStatutory() {
  return db.statutoryDeduction.findMany({
    orderBy: [{ kind: "asc" }, { name: "asc" }],
  });
}

export async function listActiveStatutory() {
  return db.statutoryDeduction.findMany({
    where: { active: true },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
  });
}

export async function getStatutory(id: string) {
  return db.statutoryDeduction.findUnique({ where: { id } });
}

export async function createStatutory(input: StatutoryCreateInput) {
  const created = await db.statutoryDeduction.create({
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      kind: input.kind as StatutoryKind,
      employeeRate: Math.round(input.employeeRatePercent * 100),
      employerRate: Math.round(input.employerRatePercent * 100),
      ceilingPaise: input.ceilingRupees != null ? Math.round(input.ceilingRupees * 100) : null,
      thresholdPaise: input.thresholdRupees != null ? Math.round(input.thresholdRupees * 100) : null,
      appliesTo: input.appliesTo,
      description: input.description ?? null,
      active: input.active,
    },
  });
  await recordAudit({
    action: "statutory_deduction.create",
    entity: "StatutoryDeduction",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateStatutory(id: string, input: StatutoryCreateInput) {
  const before = await db.statutoryDeduction.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.statutoryDeduction.update({
    where: { id },
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      kind: input.kind as StatutoryKind,
      employeeRate: Math.round(input.employeeRatePercent * 100),
      employerRate: Math.round(input.employerRatePercent * 100),
      ceilingPaise: input.ceilingRupees != null ? Math.round(input.ceilingRupees * 100) : null,
      thresholdPaise: input.thresholdRupees != null ? Math.round(input.thresholdRupees * 100) : null,
      appliesTo: input.appliesTo,
      description: input.description ?? null,
      active: input.active,
    },
  });
  await recordAudit({
    action: "statutory_deduction.update",
    entity: "StatutoryDeduction",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteStatutory(id: string) {
  const before = await db.statutoryDeduction.findUnique({ where: { id } });
  if (!before) return;
  await db.statutoryDeduction.delete({ where: { id } });
  await recordAudit({
    action: "statutory_deduction.delete",
    entity: "StatutoryDeduction",
    entityId: id,
    before,
  });
}

/**
 * Compute the employee-side deduction for a given gross+basic in paise.
 * Returns paise amount.
 */
export function computeDeduction(
  rule: { employeeRate: number; ceilingPaise: number | null; thresholdPaise: number | null; appliesTo: string },
  basicPaise: number,
  grossPaise: number,
): number {
  const base = rule.appliesTo === "GROSS" ? grossPaise : basicPaise;
  if (rule.thresholdPaise != null && grossPaise < rule.thresholdPaise) return 0;
  const cappedBase = rule.ceilingPaise != null ? Math.min(base, rule.ceilingPaise) : base;
  return Math.round((cappedBase * rule.employeeRate) / 10_000);
}
