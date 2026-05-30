"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  bulkMarkStaffAttendance,
  bulkStaffMarkSchema,
} from "@/server/staff-attendance/service";

export type ActionResult = { ok: true; count?: number } | { ok: false; error: string };

export async function bulkMarkStaffAction(payload: {
  date: string;
  records: { staffId: string; status: string; checkIn?: string; checkOut?: string; notes?: string }[];
}): Promise<ActionResult> {
  const session = await requireRole(["ADMIN"]);

  const parsed = bulkStaffMarkSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await bulkMarkStaffAttendance(parsed.data, session.user.id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to mark" };
  }
  revalidatePath("/admin/staff/attendance");
  revalidatePath("/admin/staff");
  return { ok: true, count: parsed.data.records.length };
}
