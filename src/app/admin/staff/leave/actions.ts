"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { getStaffByUserId } from "@/server/staff/service";
import {
  approveApplication,
  cancelApplication,
  rejectApplication,
} from "@/server/leave-application/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function approveLeaveAction(
  applicationId: string,
  comment?: string,
): Promise<ActionResult> {
  const session = await requireRole(["ADMIN"]);
  const approver = await getStaffByUserId(session.user.id);
  // Admin might not have a Staff row — that's fine. Fall back to a fake.
  if (!approver) {
    // Find any staff to act as approver placeholder. In a real ERP the
    // admin would also have a Staff record.
    return { ok: false, error: "Admin user has no Staff profile to record as approver." };
  }
  try {
    await approveApplication(applicationId, approver.id, comment);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave");
  revalidatePath("/admin/staff/leave/balance");
  revalidatePath("/admin/staff/attendance");
  return { ok: true };
}

export async function rejectLeaveAction(
  applicationId: string,
  reason?: string,
): Promise<ActionResult> {
  const session = await requireRole(["ADMIN"]);
  const approver = await getStaffByUserId(session.user.id);
  if (!approver) {
    return { ok: false, error: "Admin user has no Staff profile to record as approver." };
  }
  try {
    await rejectApplication(applicationId, approver.id, reason);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave");
  return { ok: true };
}

export async function cancelLeaveAction(applicationId: string): Promise<ActionResult> {
  const session = await requireRole(["ADMIN"]);
  const staff = await getStaffByUserId(session.user.id);
  try {
    await cancelApplication(applicationId, staff?.id ?? null, { allowAdminOverride: true });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/leave");
  revalidatePath("/admin/staff/leave/balance");
  revalidatePath("/admin/staff/attendance");
  return { ok: true };
}
