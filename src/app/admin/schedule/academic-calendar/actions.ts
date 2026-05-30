"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { createAcademicEntry, updateAcademicEntry, deleteAcademicEntry, academicCalendarSchema } from "@/server/academic-calendar/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createEntryAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = academicCalendarSchema.safeParse({
    ...readForm(formData),
    isPublished: formData.get("isPublished") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createAcademicEntry(parsed.data);
    revalidatePath("/admin/schedule/academic-calendar");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateEntryAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = academicCalendarSchema.safeParse({
    ...readForm(formData),
    isPublished: formData.get("isPublished") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateAcademicEntry(id, parsed.data);
    revalidatePath("/admin/schedule/academic-calendar");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteEntryAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteAcademicEntry(id);
    revalidatePath("/admin/schedule/academic-calendar");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
