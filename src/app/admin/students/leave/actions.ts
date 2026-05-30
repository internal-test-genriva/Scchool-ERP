"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireSession } from "@/server/auth/guard";
import {
  applyLeave, decideLeave, cancelLeave, leaveApplySchema,
} from "@/server/student-leave/service";
import { db } from "@/lib/db";

export type Result = { ok: true } | { ok: false; error: string };

export async function applyLeaveAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER", "PARENT"]);
  const parsed = leaveApplySchema.safeParse({
    studentId: formData.get("studentId"),
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
    reason: formData.get("reason"),
    appliedBy: formData.get("appliedBy") || "ADMIN",
    appliedByName: formData.get("appliedByName") || undefined,
    attachmentUrl: formData.get("attachmentUrl") || "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await applyLeave(parsed.data);
    revalidatePath("/admin/students/leave");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

async function findApproverStaffId(userId: string) {
  const staff = await db.staff.findFirst({ where: { userId }, select: { id: true } });
  return staff?.id;
}

export async function approveLeaveAction(id: string, comment?: string): Promise<Result> {
  const session = await requireRole(["ADMIN", "TEACHER"]);
  const approverId = await findApproverStaffId(session.user.id);
  if (!approverId) return { ok: false, error: "Approver staff record not found" };
  try {
    await decideLeave(id, approverId, "APPROVED", comment);
    revalidatePath("/admin/students/leave");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function rejectLeaveAction(id: string, comment?: string): Promise<Result> {
  const session = await requireRole(["ADMIN", "TEACHER"]);
  const approverId = await findApproverStaffId(session.user.id);
  if (!approverId) return { ok: false, error: "Approver staff record not found" };
  try {
    await decideLeave(id, approverId, "REJECTED", comment);
    revalidatePath("/admin/students/leave");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function cancelLeaveAction(id: string): Promise<Result> {
  await requireSession();
  try {
    await cancelLeave(id);
    revalidatePath("/admin/students/leave");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
