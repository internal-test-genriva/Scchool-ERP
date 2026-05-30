"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import { saveMarks, markEntryBatchSchema, bulkUploadMarks } from "@/server/mark-entry/service";

export type Result = { ok: true; saved?: number; skipped?: number } | { ok: false; error: string };

export async function saveMarksAction(
  examActivityId: string,
  rows: Array<{
    studentId: string;
    marksObtained?: number | null;
    theoryMarks?: number | null;
    practicalMarks?: number | null;
    internalMarks?: number | null;
    status: "PRESENT" | "ABSENT" | "EXEMPTED";
    remark?: string | null;
  }>,
): Promise<Result> {
  const session = await requireRole(["ADMIN", "TEACHER"]);
  const parsed = markEntryBatchSchema.safeParse({ examActivityId, rows });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await saveMarks(parsed.data, session.user.id);
    // Marks changed → result-view aggregations + activity stats stale.
    invalidate(["mark-entry", "result-view", "exam-activity:list"]);
    revalidatePath("/admin/result/mark-entry");
    revalidatePath("/admin/result/result-view");
    revalidatePath("/admin/result/analysis");
    return { ok: true, saved: r.saved };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function bulkUploadAction(
  examActivityId: string,
  rows: Array<{ admissionNo: string; marks: number }>,
): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    const r = await bulkUploadMarks(examActivityId, rows);
    invalidate(["mark-entry", "result-view", "exam-activity:list"]);
    revalidatePath("/admin/result/mark-entry");
    revalidatePath("/admin/result/result-view");
    revalidatePath("/admin/result/analysis");
    return { ok: true, saved: r.saved, skipped: r.skipped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
