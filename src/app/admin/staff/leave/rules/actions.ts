"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { leaveRuleSchema, upsertRule } from "@/server/leave-rule/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function flag(formData: FormData, key: string) {
  const v = formData.get(key);
  return v === "on" || v === "true" || v === "1";
}

export async function upsertRuleAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = leaveRuleSchema.safeParse({
    leaveTypeId: formData.get("leaveTypeId"),
    maxYearly: formData.get("maxYearly"),
    maxConsecutive: formData.get("maxConsecutive"),
    minNoticeDays: formData.get("minNoticeDays"),
    carryForwardLimit: formData.get("carryForwardLimit"),
    sandwichRule: flag(formData, "sandwichRule"),
    autoApprove: flag(formData, "autoApprove"),
    restrictedDuringProbation: flag(formData, "restrictedDuringProbation"),
    allowNegativeBalance: flag(formData, "allowNegativeBalance"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await upsertRule(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave/rules");
  return { ok: true };
}
