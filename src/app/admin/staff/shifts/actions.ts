"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  assignSchema,
  bulkAssignShifts,
  bulkAssignSchema,
  createShift,
  deleteAssignment,
  deleteShift,
  shiftSchema,
  updateShift,
} from "@/server/shift/service";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

function parseShift(formData: FormData) {
  return shiftSchema.safeParse({
    name: formData.get("name"),
    code: String(formData.get("code") ?? "").toUpperCase(),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    graceMinutes: formData.get("graceMinutes"),
    color: formData.get("color") ?? "blue",
    active: formData.get("active") === "true" || formData.get("active") === "on",
    notes: formData.get("notes"),
  });
}

export async function createShiftAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseShift(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createShift(parsed.data);
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidatePath("/admin/staff/shifts");
  return { ok: true };
}

export async function updateShiftAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseShift(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateShift(id, parsed.data);
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidatePath("/admin/staff/shifts");
  return { ok: true };
}

export async function deleteShiftAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteShift(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidatePath("/admin/staff/shifts");
  return { ok: true };
}

export async function bulkAssignAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const staffIds = formData.getAll("staffIds").map(String).filter(Boolean);
  const parsed = bulkAssignSchema.safeParse({
    shiftId: formData.get("shiftId"),
    staffIds,
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
    skipWeeklyOffs: formData.get("skipWeeklyOffs") === "true" || formData.get("skipWeeklyOffs") === "on",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const result = await bulkAssignShifts(parsed.data);
    revalidatePath("/admin/staff/shifts");
    return { ok: true, message: `Assigned ${result.count} shift days` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteAssignmentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteAssignment(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidatePath("/admin/staff/shifts");
  return { ok: true };
}
