import type { PunchType } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getShiftForStaffOnDate } from "@/server/shift/service";
import {
  getSchoolTimezone,
  partsInTz,
  hhmmToMinutes,
  dayKeyInTz,
  minutesSinceMidnight,
} from "@/lib/timezone";

/**
 * Record a punch for the given staff. Auto-marks attendance on first IN of
 * the day, computes late minutes from the assigned shift if any.
 *
 * All time math goes through the school's configured timezone — the wall
 * clock the staff member sees on their phone is what gets recorded as
 * checkIn/checkOut, and that wall clock is what's compared against
 * Shift.startTime. Shift.startTime is stored as a local "HH:MM" string,
 * NOT a UTC instant — using getUTCHours()/UTC dates here would break
 * every non-UTC deployment.
 */
export async function recordPunch(
  staffId: string,
  type: PunchType,
  meta: { ip?: string | null; userAgent?: string | null; notes?: string | null } = {},
) {
  const tz = await getSchoolTimezone();
  const now = new Date();
  const today = dayKeyInTz(now, tz);
  const nowParts = partsInTz(now, tz);
  const nowHHMM = nowParts.hhmm;
  const nowMinutes = nowParts.hour * 60 + nowParts.minute;

  const punch = await db.punch.create({
    data: {
      staffId,
      type,
      timestamp: now,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
      notes: meta.notes ?? null,
    },
  });

  // Auto-attendance: on first IN of the day, mark PRESENT (or HALF_DAY if very late).
  if (type === "IN") {
    const existing = await db.staffAttendance.findUnique({
      where: { staffId_date: { staffId, date: today } },
    });

    if (!existing) {
      const assignment = await getShiftForStaffOnDate(staffId, today);
      let lateMinutes = 0;
      let status: "PRESENT" | "HALF_DAY" = "PRESENT";

      if (assignment?.shift) {
        const shiftStartMinutes = hhmmToMinutes(assignment.shift.startTime);
        const diffMin = nowMinutes - shiftStartMinutes;
        if (diffMin > assignment.shift.graceMinutes) {
          lateMinutes = diffMin - assignment.shift.graceMinutes;
        }
        // > 4 hours late = half day
        if (lateMinutes > 240) status = "HALF_DAY";
      }

      await db.staffAttendance.create({
        data: {
          staffId,
          date: today,
          status,
          checkIn: nowHHMM,
          notes: lateMinutes > 0 ? `Punch IN late by ${lateMinutes}min` : null,
        },
      });
    } else if (!existing.checkIn) {
      await db.staffAttendance.update({
        where: { id: existing.id },
        data: { checkIn: nowHHMM },
      });
    }
  } else if (type === "OUT") {
    const existing = await db.staffAttendance.findUnique({
      where: { staffId_date: { staffId, date: today } },
    });
    if (existing) {
      await db.staffAttendance.update({
        where: { id: existing.id },
        data: { checkOut: nowHHMM },
      });
    }
  }

  await recordAudit({
    action: `punch.${type.toLowerCase()}`,
    entity: "Punch",
    entityId: punch.id,
    after: punch,
  });

  return punch;
}

export async function listPunchesForStaff(staffId: string, day?: Date) {
  if (day) {
    const tz = await getSchoolTimezone();
    const start = dayKeyInTz(day, tz);
    const end = new Date(start.getTime() + 86_400_000);
    return db.punch.findMany({
      where: { staffId, timestamp: { gte: start, lt: end } },
      orderBy: { timestamp: "asc" },
    });
  }
  return db.punch.findMany({
    where: { staffId },
    orderBy: { timestamp: "desc" },
    take: 50,
  });
}

export async function listPunchesForDate(date: Date) {
  const tz = await getSchoolTimezone();
  const start = dayKeyInTz(date, tz);
  const end = new Date(start.getTime() + 86_400_000);
  return db.punch.findMany({
    where: { timestamp: { gte: start, lt: end } },
    orderBy: { timestamp: "desc" },
    include: {
      staff: {
        select: {
          id: true, firstName: true, lastName: true,
          employeeNo: true, photoUrl: true,
          department: { select: { name: true } },
        },
      },
    },
  });
}

export type DayPunchSummary = {
  firstIn: string | null;
  lastOut: string | null;
  workedMinutes: number | null;
};

/**
 * Summarise a day's punches into firstIn / lastOut / workedMinutes.
 * Times are formatted in the school's timezone so the UI always shows
 * wall-clock that matches what staff see on their devices.
 *
 * Now async because we resolve the timezone once per call — call sites
 * already used async for the surrounding queries, so this is a no-op.
 */
export async function summarisePunchesForDay(
  punches: { type: PunchType; timestamp: Date }[],
): Promise<DayPunchSummary> {
  if (punches.length === 0) return { firstIn: null, lastOut: null, workedMinutes: null };
  const tz = await getSchoolTimezone();
  const ins = punches.filter((p) => p.type === "IN").sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  const outs = punches.filter((p) => p.type === "OUT").sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  const firstIn = ins[0]?.timestamp ?? null;
  const lastOut = outs.length > 0 ? outs[outs.length - 1]!.timestamp : null;

  let worked: number | null = null;
  if (firstIn && lastOut && lastOut.getTime() > firstIn.getTime()) {
    // Real elapsed wall time is timezone-independent — minutes are minutes.
    worked = Math.floor((lastOut.getTime() - firstIn.getTime()) / 60_000);
  }

  return {
    firstIn: firstIn ? partsInTz(firstIn, tz).hhmm : null,
    lastOut: lastOut ? partsInTz(lastOut, tz).hhmm : null,
    workedMinutes: worked,
  };
}

// Re-export for any caller that wanted the helper directly.
export { minutesSinceMidnight };
