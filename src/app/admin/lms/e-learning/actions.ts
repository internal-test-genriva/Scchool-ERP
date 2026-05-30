"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createCourse, updateCourse, deleteCourse, addLesson, deleteLesson,
  courseSchema, lessonSchema,
} from "@/server/e-learning/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createCourseAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = courseSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const c = await createCourse(parsed.data);
    revalidatePath("/admin/lms/e-learning");
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateCourseAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = courseSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateCourse(id, parsed.data);
    revalidatePath("/admin/lms/e-learning");
    revalidatePath(`/admin/lms/e-learning/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteCourseAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteCourse(id);
    revalidatePath("/admin/lms/e-learning");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addLessonAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = lessonSchema.safeParse({
    ...readForm(formData),
    isPreview: formData.get("isPreview") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const l = await addLesson(parsed.data);
    revalidatePath(`/admin/lms/e-learning/${parsed.data.courseId}`);
    return { ok: true, id: l.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteLessonAction(id: string, courseId: string): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await deleteLesson(id);
    revalidatePath(`/admin/lms/e-learning/${courseId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
