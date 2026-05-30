"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createSyllabus, updateSyllabus, deleteSyllabus, syllabusSchema,
  addChapter, updateChapter, deleteChapter, toggleChapterCompleted, chapterSchema,
} from "@/server/syllabus/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createSyllabusAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = syllabusSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const s = await createSyllabus(parsed.data);
    revalidatePath("/admin/exam/syllabus");
    return { ok: true, id: s.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateSyllabusAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = syllabusSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateSyllabus(id, parsed.data);
    revalidatePath("/admin/exam/syllabus");
    revalidatePath(`/admin/exam/syllabus/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteSyllabusAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteSyllabus(id);
    revalidatePath("/admin/exam/syllabus");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addChapterAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = chapterSchema.safeParse({
    ...readForm(formData),
    isCompleted: formData.get("isCompleted") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const c = await addChapter(parsed.data);
    revalidatePath(`/admin/exam/syllabus/${parsed.data.syllabusId}`);
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateChapterAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = chapterSchema.safeParse({
    ...readForm(formData),
    isCompleted: formData.get("isCompleted") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateChapter(id, parsed.data);
    revalidatePath(`/admin/exam/syllabus/${parsed.data.syllabusId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function toggleChapterAction(id: string, syllabusId: string): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await toggleChapterCompleted(id);
    revalidatePath(`/admin/exam/syllabus/${syllabusId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteChapterAction(id: string, syllabusId: string): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await deleteChapter(id);
    revalidatePath(`/admin/exam/syllabus/${syllabusId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
