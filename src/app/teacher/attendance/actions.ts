"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  bulkMarkAttendance,
  bulkMarkSchema,
} from "@/server/attendance/service";

export type SaveResult =
  | { ok: true; saved: number }
  | { ok: false; error: string };

export async function saveAttendanceAction(input: unknown): Promise<SaveResult> {
  await requireRole(["TEACHER", "ADMIN"]);
  const parsed = bulkMarkSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await bulkMarkAttendance(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to save" };
  }
  revalidatePath("/teacher/attendance");
  revalidatePath("/admin/attendance");
  return { ok: true, saved: parsed.data.records.length };
}
