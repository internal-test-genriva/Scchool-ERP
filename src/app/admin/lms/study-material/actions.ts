"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createStudyMaterial, updateStudyMaterial, deleteStudyMaterial, studyMaterialSchema,
} from "@/server/study-material/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createMaterialAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = studyMaterialSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const m = await createStudyMaterial(parsed.data);
    revalidatePath("/admin/lms/study-material");
    return { ok: true, id: m.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateMaterialAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = studyMaterialSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateStudyMaterial(id, parsed.data);
    revalidatePath("/admin/lms/study-material");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteMaterialAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteStudyMaterial(id);
    revalidatePath("/admin/lms/study-material");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
