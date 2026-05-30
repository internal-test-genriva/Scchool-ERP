"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  addStudentSubject,
  removeStudentSubject,
  studentSubjectCreateSchema,
  bulkAssign,
} from "@/server/student-subject/service";

export type SubResult = { ok: true } | { ok: false; error: string };

export async function addStudentSubjectAction(formData: FormData): Promise<SubResult> {
  await requireRole(["ADMIN"]);
  const parsed = studentSubjectCreateSchema.safeParse({
    studentId: formData.get("studentId"),
    subjectId: formData.get("subjectId"),
    isElective: formData.get("isElective") !== "false",
    isOptional: formData.get("isOptional") === "true",
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await addStudentSubject(parsed.data);
    revalidatePath("/admin/students/subjects");
    revalidatePath(`/admin/students/${parsed.data.studentId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function removeStudentSubjectAction(id: string): Promise<SubResult> {
  await requireRole(["ADMIN"]);
  try {
    await removeStudentSubject(id);
    revalidatePath("/admin/students/subjects");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function bulkAssignSubjectAction(formData: FormData): Promise<SubResult & { added?: number }> {
  await requireRole(["ADMIN"]);
  const subjectId = formData.get("subjectId");
  const studentsRaw = formData.get("studentIds");
  if (typeof subjectId !== "string") return { ok: false, error: "subjectId missing" };
  if (typeof studentsRaw !== "string") return { ok: false, error: "studentIds missing" };
  let ids: string[] = [];
  try { ids = JSON.parse(studentsRaw); } catch { return { ok: false, error: "Invalid student list" }; }
  try {
    const { added } = await bulkAssign(subjectId, ids);
    revalidatePath("/admin/students/subjects");
    return { ok: true, added };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
