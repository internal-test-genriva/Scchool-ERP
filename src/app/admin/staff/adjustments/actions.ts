"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  adjustmentSchema,
  cancelAdjustment,
  createAdjustment,
  deleteAdjustment,
} from "@/server/payroll-adjustment/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createAdjustmentAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = adjustmentSchema.safeParse({
    staffId: formData.get("staffId"),
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    reason: formData.get("reason"),
    year: formData.get("year"),
    month: formData.get("month"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createAdjustment(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/adjustments");
  revalidatePath(`/admin/staff/${parsed.data.staffId}`);
  return { ok: true };
}

export async function cancelAdjustmentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await cancelAdjustment(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/adjustments");
  return { ok: true };
}

export async function deleteAdjustmentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteAdjustment(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/adjustments");
  return { ok: true };
}
