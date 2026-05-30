"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { settingsSchema, updateSchoolSettings } from "@/server/settings/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function updateSettingsAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) {
    obj[k] = typeof v === "string" ? v : v.name;
  }
  const parsed = settingsSchema.safeParse(obj);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateSchoolSettings(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update" };
  }
  revalidatePath("/admin/settings");
  revalidatePath("/admin", "layout"); // settings appear in shell
  return { ok: true };
}
