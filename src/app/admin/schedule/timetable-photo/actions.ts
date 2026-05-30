"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { createTimetablePhoto, updateTimetablePhoto, deleteTimetablePhoto, timetablePhotoSchema } from "@/server/timetable-photo/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createPhotoAction(formData: FormData): Promise<Result> {
  const session = await requireRole(["ADMIN", "TEACHER"]);
  const parsed = timetablePhotoSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createTimetablePhoto(parsed.data, session.user.id);
    revalidatePath("/admin/schedule/timetable-photo");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updatePhotoAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = timetablePhotoSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateTimetablePhoto(id, parsed.data);
    revalidatePath("/admin/schedule/timetable-photo");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deletePhotoAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteTimetablePhoto(id);
    revalidatePath("/admin/schedule/timetable-photo");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
