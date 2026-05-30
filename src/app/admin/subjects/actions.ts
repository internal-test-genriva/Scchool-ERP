"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  createSubject,
  deleteSubject,
  subjectSchema,
  updateSubject,
} from "@/server/subject/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function parse(formData: FormData) {
  return subjectSchema.safeParse({
    name: formData.get("name"),
    code: (formData.get("code") as string | null)?.toUpperCase() ?? "",
  });
}

export async function createSubjectAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createSubject(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create" };
  }
  invalidate(["subjects:list", "subjects"]);
  revalidatePath("/admin/subjects");
  return { ok: true };
}

export async function updateSubjectAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateSubject(id, parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update" };
  }
  invalidate(["subjects:list", "subjects"]);
  revalidatePath("/admin/subjects");
  return { ok: true };
}

export async function deleteSubjectAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteSubject(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete" };
  }
  invalidate(["subjects:list", "subjects"]);
  revalidatePath("/admin/subjects");
  return { ok: true };
}
