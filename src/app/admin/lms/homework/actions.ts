"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createHomework, updateHomework, deleteHomework, gradeSubmission, homeworkSchema,
} from "@/server/homework/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createHomeworkAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = homeworkSchema.safeParse({
    ...readForm(formData),
    allowLateSubmission: formData.get("allowLateSubmission") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const h = await createHomework(parsed.data);
    revalidatePath("/admin/lms/homework");
    return { ok: true, id: h.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateHomeworkAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = homeworkSchema.safeParse({
    ...readForm(formData),
    allowLateSubmission: formData.get("allowLateSubmission") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateHomework(id, parsed.data);
    revalidatePath("/admin/lms/homework");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteHomeworkAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteHomework(id);
    revalidatePath("/admin/lms/homework");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function gradeSubmissionAction(
  id: string, score: number, feedback?: string,
): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await gradeSubmission(id, score, feedback);
    revalidatePath("/admin/lms/homework");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
