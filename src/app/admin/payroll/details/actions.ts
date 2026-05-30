"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  upsertStaffOverride, removeStaffOverride, upsertOverrideSchema, setStaffTemplate,
} from "@/server/salary-detail/service";

export type Result = { ok: true } | { ok: false; error: string };

export async function upsertOverrideAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = upsertOverrideSchema.safeParse({
    staffId: formData.get("staffId"),
    componentId: formData.get("componentId"),
    valueRupeesOrPercent: formData.get("valueRupeesOrPercent"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await upsertStaffOverride(parsed.data);
    revalidatePath(`/admin/payroll/details?staffId=${parsed.data.staffId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function removeOverrideAction(staffId: string, componentId: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await removeStaffOverride(staffId, componentId);
    revalidatePath(`/admin/payroll/details?staffId=${staffId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setStaffTemplateAction(
  staffId: string, templateId: string | null,
): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await setStaffTemplate(staffId, templateId);
    revalidatePath(`/admin/payroll/details?staffId=${staffId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
