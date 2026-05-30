"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  calendarSchema,
  createHoliday,
  deleteHoliday,
  holidaySchema,
  upsertCalendar,
  WEEKDAYS,
  type Weekday,
} from "@/server/workday/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createHolidayAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = holidaySchema.safeParse({
    date: formData.get("date"),
    name: formData.get("name"),
    type: formData.get("type") ?? "GAZETTED",
    description: formData.get("description"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createHoliday(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/workday");
  revalidatePath("/admin/staff/attendance");
  return { ok: true };
}

export async function deleteHolidayAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteHoliday(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/workday");
  revalidatePath("/admin/staff/attendance");
  return { ok: true };
}

export async function saveCalendarAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const offs: Weekday[] = [];
  for (const d of WEEKDAYS) {
    const v = formData.get(`off.${d}`);
    if (v === "on" || v === "true") offs.push(d);
  }
  const parsed = calendarSchema.safeParse({
    year: formData.get("year"),
    weeklyOffs: offs,
    totalWorkingDays: formData.get("totalWorkingDays") || null,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await upsertCalendar(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/workday");
  return { ok: true };
}
