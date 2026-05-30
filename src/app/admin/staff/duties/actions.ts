"use server";

import { revalidatePath } from "next/cache";
import type { DutyStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import {
  createDuty,
  deleteDuty,
  detectConflicts,
  DUTY_STATUSES,
  dutySchema,
  setDutyStatus,
} from "@/server/duty/service";

export type ActionResult =
  | { ok: true; conflicts?: { staffName: string; dutyTitle: string }[] }
  | { ok: false; error: string };

export async function createDutyAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const staffIds = formData.getAll("staffIds").map(String).filter(Boolean);
  const parsed = dutySchema.safeParse({
    title: formData.get("title"),
    type: formData.get("type"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    location: formData.get("location"),
    notes: formData.get("notes"),
    staffIds,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };

  // Conflict detection (warning, not blocking)
  const conflicts = await detectConflicts(
    parsed.data.staffIds,
    parsed.data.date,
    parsed.data.startTime ?? null,
    parsed.data.endTime ?? null,
  );

  try {
    await createDuty(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }

  revalidatePath("/admin/staff/duties");

  return {
    ok: true,
    conflicts: conflicts.map((c) => ({
      staffName: `${c.staff.firstName} ${c.staff.lastName}`,
      dutyTitle: c.duty.title,
    })),
  };
}

export async function setDutyStatusAction(id: string, status: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  if (!(DUTY_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, error: "Invalid status" };
  }
  try {
    await setDutyStatus(id, status as DutyStatus);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/duties");
  return { ok: true };
}

export async function deleteDutyAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteDuty(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/duties");
  return { ok: true };
}
