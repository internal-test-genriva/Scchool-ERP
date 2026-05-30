"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  createStaff,
  restoreStaff,
  softDeleteStaff,
  staffCreateSchema,
  staffUpdateSchema,
  updateStaff,
} from "@/server/staff/service";

export type ActionResult =
  | { ok: true; id?: string; tempPassword?: string }
  | { ok: false; error: string };

function fail(error: string): ActionResult {
  return { ok: false, error };
}

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) {
    if (k === "subjectIds") {
      obj.subjectIds = (obj.subjectIds as string[] | undefined) ?? [];
      (obj.subjectIds as string[]).push(typeof v === "string" ? v : v.name);
    } else {
      obj[k] = typeof v === "string" ? v : v.name;
    }
  }
  if (!obj.subjectIds) obj.subjectIds = [];
  return obj;
}

export async function createStaffAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = staffCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    const created = await createStaff(parsed.data);
    invalidate(["staff:list", "staff:stats", "staff", "departments:list"]);
    revalidatePath("/admin/staff");
    return { ok: true, id: created.id, tempPassword: created.tempPassword };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to create");
  }
}

export async function updateStaffAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = staffUpdateSchema.safeParse(readForm(formData));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    await updateStaff(id, parsed.data);
    invalidate(["staff:list", `staff:detail:${id}`, "staff", "departments:list"]);
    revalidatePath("/admin/staff");
    revalidatePath(`/admin/staff/${id}`);
    return { ok: true };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to update");
  }
}

export async function deleteStaffAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await softDeleteStaff(id);
    invalidate(["staff:list", `staff:detail:${id}`, "staff:stats", "staff", "departments:list"]);
    revalidatePath("/admin/staff");
    revalidatePath(`/admin/staff/${id}`);
    return { ok: true };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to delete");
  }
}

export async function restoreStaffAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await restoreStaff(id);
    invalidate(["staff:list", `staff:detail:${id}`, "staff:stats", "staff", "departments:list"]);
    revalidatePath("/admin/staff");
    revalidatePath(`/admin/staff/${id}`);
    return { ok: true };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to restore");
  }
}
