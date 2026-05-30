"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  EXIT_CHECKLIST_ITEMS,
  reactivate,
  separate,
  separationSchema,
  updateExitChecklist,
} from "@/server/separation/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function separateAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);

  // Reconstruct checklist from individual booleans
  const checklist: Record<string, boolean> = {};
  for (const item of EXIT_CHECKLIST_ITEMS) {
    const v = formData.get(`checklist.${item.key}`);
    checklist[item.key] = v === "on" || v === "true" || v === "1";
  }

  const parsed = separationSchema.safeParse({
    staffId: formData.get("staffId"),
    reason: formData.get("reason"),
    separationDate: formData.get("separationDate"),
    finalSettlement: formData.get("finalSettlement"),
    exitChecklist: checklist,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await separate(parsed.data);
    revalidatePath("/admin/staff/left");
    revalidatePath("/admin/staff");
    revalidatePath(`/admin/staff/${parsed.data.staffId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function reactivateAction(staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await reactivate(staffId);
    revalidatePath("/admin/staff/left");
    revalidatePath("/admin/staff");
    revalidatePath(`/admin/staff/${staffId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateExitChecklistAction(
  staffId: string,
  formData: FormData,
): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const checklist: Record<string, boolean> = {};
  for (const item of EXIT_CHECKLIST_ITEMS) {
    const v = formData.get(`checklist.${item.key}`);
    checklist[item.key] = v === "on" || v === "true" || v === "1";
  }
  try {
    await updateExitChecklist(staffId, checklist);
    revalidatePath("/admin/staff/left");
    revalidatePath(`/admin/staff/${staffId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
