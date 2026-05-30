"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { resultSettingSchema, updateResultSetting } from "@/server/result-setting/service";

export type Result = { ok: true } | { ok: false; error: string };

export async function saveSettingAction(input: unknown): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = resultSettingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateResultSetting(parsed.data);
    revalidatePath("/admin/result/setting");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
