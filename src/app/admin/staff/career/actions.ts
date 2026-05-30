"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  careerEventSchema,
  createCareerEvent,
  deleteCareerEvent,
} from "@/server/career/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createCareerEventAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = careerEventSchema.safeParse({
    staffId: formData.get("staffId"),
    type: formData.get("type"),
    effectiveDate: formData.get("effectiveDate"),
    fromValue: formData.get("fromValue"),
    toValue: formData.get("toValue"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createCareerEvent(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/career");
  revalidatePath(`/admin/staff/${parsed.data.staffId}`);
  return { ok: true };
}

export async function deleteCareerEventAction(id: string, staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteCareerEvent(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/career");
  revalidatePath(`/admin/staff/${staffId}`);
  return { ok: true };
}
