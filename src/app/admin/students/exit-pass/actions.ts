"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createExitPass, exitPassCreateSchema, approveExitPass, rejectExitPass, markReturned,
} from "@/server/exit-pass/service";
import { db } from "@/lib/db";

export type Result = { ok: true } | { ok: false; error: string };

export async function createExitPassAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = exitPassCreateSchema.safeParse({
    studentId: formData.get("studentId"),
    date: formData.get("date"),
    outTime: formData.get("outTime"),
    expectedReturnTime: formData.get("expectedReturnTime") || undefined,
    reason: formData.get("reason"),
    pickupBy: formData.get("pickupBy") || undefined,
    pickupContact: formData.get("pickupContact") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createExitPass(parsed.data);
    revalidatePath("/admin/students/exit-pass");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

async function findApproverStaffId(userId: string) {
  const staff = await db.staff.findFirst({ where: { userId }, select: { id: true } });
  return staff?.id;
}

export async function approveExitPassAction(id: string): Promise<Result> {
  const session = await requireRole(["ADMIN", "TEACHER"]);
  const approverId = await findApproverStaffId(session.user.id);
  if (!approverId) return { ok: false, error: "Approver staff record not found" };
  try {
    await approveExitPass(id, approverId);
    revalidatePath("/admin/students/exit-pass");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function rejectExitPassAction(id: string, reason?: string): Promise<Result> {
  const session = await requireRole(["ADMIN", "TEACHER"]);
  const approverId = await findApproverStaffId(session.user.id);
  if (!approverId) return { ok: false, error: "Approver staff record not found" };
  try {
    await rejectExitPass(id, approverId, reason);
    revalidatePath("/admin/students/exit-pass");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function markReturnedAction(id: string, time?: string): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    const t = time ?? new Date().toTimeString().slice(0, 5);
    await markReturned(id, t);
    revalidatePath("/admin/students/exit-pass");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
