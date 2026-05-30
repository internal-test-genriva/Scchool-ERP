"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { createEvent, updateEvent, deleteEvent, eventSchema } from "@/server/event/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createEventAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = eventSchema.safeParse({
    ...readForm(formData),
    isPublic: formData.get("isPublic") === "true",
    cancelled: formData.get("cancelled") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createEvent(parsed.data);
    revalidatePath("/admin/schedule/event");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateEventAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = eventSchema.safeParse({
    ...readForm(formData),
    isPublic: formData.get("isPublic") === "true",
    cancelled: formData.get("cancelled") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateEvent(id, parsed.data);
    revalidatePath("/admin/schedule/event");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteEventAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteEvent(id);
    revalidatePath("/admin/schedule/event");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
