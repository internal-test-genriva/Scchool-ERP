"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { updatePayrollSettings, settingsSchema } from "@/server/payroll-settings/service";

export type Result = { ok: true } | { ok: false; error: string };

export async function saveSettingsAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  const parsed = settingsSchema.safeParse(obj);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updatePayrollSettings(parsed.data);
    revalidatePath("/admin/payroll/configuration");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
