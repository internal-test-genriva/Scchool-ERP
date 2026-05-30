import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const leaveRuleSchema = z.object({
  leaveTypeId: z.string().min(1),
  maxYearly: z.coerce.number().int().min(0).max(365).default(12),
  maxConsecutive: z.coerce.number().int().min(1).max(365).default(7),
  minNoticeDays: z.coerce.number().int().min(0).max(60).default(0),
  carryForwardLimit: z.coerce.number().int().min(0).max(365).default(0),
  sandwichRule: z.coerce.boolean().default(false),
  autoApprove: z.coerce.boolean().default(false),
  restrictedDuringProbation: z.coerce.boolean().default(false),
  allowNegativeBalance: z.coerce.boolean().default(false),
});

export type LeaveRuleInput = z.infer<typeof leaveRuleSchema>;

export async function getRule(leaveTypeId: string) {
  return db.leaveRule.findUnique({ where: { leaveTypeId } });
}

export async function upsertRule(input: LeaveRuleInput) {
  const before = await db.leaveRule.findUnique({
    where: { leaveTypeId: input.leaveTypeId },
  });

  const data = {
    maxYearly: input.maxYearly,
    maxConsecutive: input.maxConsecutive,
    minNoticeDays: input.minNoticeDays,
    carryForwardLimit: input.carryForwardLimit,
    sandwichRule: input.sandwichRule,
    autoApprove: input.autoApprove,
    restrictedDuringProbation: input.restrictedDuringProbation,
    allowNegativeBalance: input.allowNegativeBalance,
  };

  const result = await db.leaveRule.upsert({
    where: { leaveTypeId: input.leaveTypeId },
    update: data,
    create: { leaveTypeId: input.leaveTypeId, ...data },
  });

  await recordAudit({
    action: before ? "leave_rule.update" : "leave_rule.create",
    entity: "LeaveRule",
    entityId: result.id,
    before: before ?? undefined,
    after: result,
  });

  return result;
}
