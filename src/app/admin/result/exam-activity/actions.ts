"use server";

import { revalidatePath } from "next/cache";
import type { ExamActivityStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  createExamActivity, updateExamActivity, deleteExamActivity, examActivitySchema, setActivityStatus,
} from "@/server/exam-activity/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createActivityAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = examActivitySchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createExamActivity(parsed.data);
    // Exam activity changes also affect Result Analysis bucketing.
    invalidate(["exam-activity:list", "exam-activity", "result-view"]);
    revalidatePath("/admin/result/exam-activity");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateActivityAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = examActivitySchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateExamActivity(id, parsed.data);
    invalidate(["exam-activity:list", `exam-activity:detail:${id}`, "exam-activity", "result-view"]);
    revalidatePath("/admin/result/exam-activity");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteActivityAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteExamActivity(id);
    invalidate(["exam-activity:list", `exam-activity:detail:${id}`, "exam-activity", "result-view", "mark-entry"]);
    revalidatePath("/admin/result/exam-activity");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setActivityStatusAction(id: string, status: ExamActivityStatus): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await setActivityStatus(id, status);
    invalidate(["exam-activity:list", `exam-activity:detail:${id}`, "exam-activity", "result-view"]);
    revalidatePath("/admin/result/exam-activity");
    revalidatePath("/admin/result/result-view");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
