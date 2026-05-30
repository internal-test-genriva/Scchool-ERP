"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  assignmentSchema,
  bulkAssignmentSchema,
  bulkAssign,
  deleteAssignment,
  assignSingle,
} from "@/server/leave-assignment/service";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export async function assignSingleAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = assignmentSchema.safeParse({
    staffId: formData.get("staffId"),
    leaveTypeId: formData.get("leaveTypeId"),
    year: formData.get("year"),
    allocated: formData.get("allocated"),
    carryForwardFromPrevious: formData.get("carryForwardFromPrevious") ?? 0,
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await assignSingle(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave/assign");
  revalidatePath("/admin/staff/leave/balance");
  return { ok: true };
}

export async function bulkAssignAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = bulkAssignmentSchema.safeParse({
    leaveTypeId: formData.get("leaveTypeId"),
    year: formData.get("year"),
    allocated: formData.get("allocated"),
    scope: formData.get("scope"),
    departmentId: formData.get("departmentId") || null,
    designation: formData.get("designation") || null,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const result = await bulkAssign(parsed.data);
    revalidatePath("/admin/staff/leave/assign");
    revalidatePath("/admin/staff/leave/balance");
    return { ok: true, message: `Assigned to ${result.count} staff` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteAssignmentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteAssignment(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave/assign");
  revalidatePath("/admin/staff/leave/balance");
  return { ok: true };
}
