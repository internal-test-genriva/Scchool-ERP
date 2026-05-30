"use server";

import { revalidatePath } from "next/cache";
import type { LiveClassStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import {
  createLiveClass, updateLiveClass, deleteLiveClass, setStatus, liveClassSchema,
} from "@/server/live-class/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createLiveClassAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = liveClassSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const c = await createLiveClass(parsed.data);
    revalidatePath("/admin/lms/live-class");
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateLiveClassAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = liveClassSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateLiveClass(id, parsed.data);
    revalidatePath("/admin/lms/live-class");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setLiveClassStatusAction(id: string, status: LiveClassStatus): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await setStatus(id, status);
    revalidatePath("/admin/lms/live-class");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteLiveClassAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteLiveClass(id);
    revalidatePath("/admin/lms/live-class");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
