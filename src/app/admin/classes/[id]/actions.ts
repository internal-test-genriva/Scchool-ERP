"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  createSection,
  deleteSection,
  sectionSchema,
  updateSection,
} from "@/server/class-section/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function fail(error: string): ActionResult {
  return { ok: false, error };
}

function parse(formData: FormData) {
  return sectionSchema.safeParse({
    name: formData.get("name"),
    classId: formData.get("classId"),
    academicYearId: formData.get("academicYearId"),
    capacity: formData.get("capacity"),
    classTeacherId: formData.get("classTeacherId") ?? "",
  });
}

export async function createSectionAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    await createSection(parsed.data);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to create");
  }
  invalidate(["sections:list", "sections", "classes:list", "classes"]);
  revalidatePath(`/admin/classes/${parsed.data.classId}`);
  return { ok: true };
}

export async function updateSectionAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    await updateSection(id, parsed.data);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to update");
  }
  invalidate(["sections:list", "sections", "classes:list", "classes"]);
  revalidatePath(`/admin/classes/${parsed.data.classId}`);
  return { ok: true };
}

export async function deleteSectionAction(
  id: string,
  classId: string,
): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteSection(id);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to delete");
  }
  invalidate(["sections:list", "sections", "classes:list", "classes"]);
  revalidatePath(`/admin/classes/${classId}`);
  return { ok: true };
}
