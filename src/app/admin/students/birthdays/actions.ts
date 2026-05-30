"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { logWish } from "@/server/birthday/service";

export type Result = { ok: true } | { ok: false; error: string };

export async function wishBirthdayAction(studentId: string, message?: string): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await logWish(studentId, message, "INAPP");
    revalidatePath("/admin/students/birthdays");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
