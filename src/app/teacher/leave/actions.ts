"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { getStaffByUserId } from "@/server/staff/service";
import {
  applicationSchema,
  cancelApplication,
  createApplication,
} from "@/server/leave-application/service";

export type ActionResult = { ok: true; id?: string; status?: string } | { ok: false; error: string };

export async function applyForLeaveAction(formData: FormData): Promise<ActionResult> {
  const session = await requireRole(["TEACHER"]);
  const staff = await getStaffByUserId(session.user.id);
  if (!staff) {
    return { ok: false, error: "Your user account isn't linked to a staff record. Ask admin." };
  }

  const parsed = applicationSchema.safeParse({
    leaveTypeId: formData.get("leaveTypeId"),
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
    halfDayFrom: formData.get("halfDayFrom") ?? "",
    halfDayTo: formData.get("halfDayTo") ?? "",
    reason: formData.get("reason"),
    attachmentUrl: formData.get("attachmentUrl"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    const result = await createApplication(staff.id, parsed.data);
    revalidatePath("/teacher/leave");
    return { ok: true, id: result.id, status: result.status };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function cancelOwnLeaveAction(applicationId: string): Promise<ActionResult> {
  const session = await requireRole(["TEACHER"]);
  const staff = await getStaffByUserId(session.user.id);
  if (!staff) return { ok: false, error: "Staff profile missing" };

  // Double-check ownership in the service layer
  try {
    await cancelApplication(applicationId, staff.id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/teacher/leave");
  return { ok: true };
}
