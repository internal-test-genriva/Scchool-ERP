"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createLeaveType,
  deleteLeaveType,
  leaveTypeSchema,
  updateLeaveType,
} from "@/server/leave-type/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function parse(formData: FormData) {
  return leaveTypeSchema.safeParse({
    name: formData.get("name"),
    code: String(formData.get("code") ?? "").toUpperCase(),
    description: formData.get("description"),
    color: formData.get("color") ?? "blue",
    isPaid: formData.get("isPaid") === "on" || formData.get("isPaid") === "true",
    sortOrder: formData.get("sortOrder") ?? 100,
    active: formData.get("active") === "on" || formData.get("active") === "true",
  });
}

export async function createLeaveTypeAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createLeaveType(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave/types");
  revalidatePath("/admin/staff/leave");
  return { ok: true };
}

export async function updateLeaveTypeAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateLeaveType(id, parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave/types");
  return { ok: true };
}

export async function deleteLeaveTypeAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteLeaveType(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave/types");
  return { ok: true };
}
