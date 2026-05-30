"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  createStudent,
  restoreStudent,
  softDeleteStudent,
  studentCreateSchema,
  studentUpdateSchema,
  updateStudent,
} from "@/server/student/service";

export type ActionResult =
  | { ok: true; id?: string; tempPassword?: string }
  | { ok: false; error: string };

function fail(error: string): ActionResult {
  return { ok: false, error };
}

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) {
    obj[k] = typeof v === "string" ? v : v.name;
  }
  return obj;
}

export async function createStudentAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = studentCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    const created = await createStudent(parsed.data);
    // Bust all student-list caches + dashboard student counts.
    invalidate(["students:list", "students:stats", "students"]);
    revalidatePath("/admin/students");
    return { ok: true, id: created.id, tempPassword: created.tempPassword };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to create");
  }
}

export async function updateStudentAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = studentUpdateSchema.safeParse(readForm(formData));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    await updateStudent(id, parsed.data);
    invalidate(["students:list", `students:detail:${id}`, "students"]);
    revalidatePath("/admin/students");
    revalidatePath(`/admin/students/${id}`);
    return { ok: true };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to update");
  }
}

export async function deleteStudentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await softDeleteStudent(id);
    invalidate(["students:list", `students:detail:${id}`, "students:stats", "students"]);
    revalidatePath("/admin/students");
    revalidatePath(`/admin/students/${id}`);
    return { ok: true };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to delete");
  }
}

export async function restoreStudentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await restoreStudent(id);
    invalidate(["students:list", `students:detail:${id}`, "students:stats", "students"]);
    revalidatePath("/admin/students");
    revalidatePath(`/admin/students/${id}`);
    return { ok: true };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to restore");
  }
}
