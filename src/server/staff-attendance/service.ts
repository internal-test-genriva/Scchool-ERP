import { z } from "zod";
import type { Prisma, StaffAttendanceStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const staffAttendanceStatusOptions = [
  "PRESENT",
  "ABSENT",
  "HALF_DAY",
  "ON_LEAVE",
  "HOLIDAY",
] as const;

export const markStaffSchema = z.object({
  staffId: z.string().min(1),
  status: z.enum(staffAttendanceStatusOptions),
  checkIn: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  checkOut: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  notes: z.string().max(200).optional().nullable(),
});

export const bulkStaffMarkSchema = z.object({
  date: z.coerce.date(),
  records: z.array(markStaffSchema).min(1),
});

export type BulkStaffMarkInput = z.infer<typeof bulkStaffMarkSchema>;

function dayOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Roster of all active staff with their attendance for the given date.
 */
export async function getStaffAttendanceForDate(date: Date) {
  const day = dayOnly(date);
  const [staffRows, holiday] = await Promise.all([
    db.staff.findMany({
      where: { deletedAt: null },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: {
        id: true,
        employeeNo: true,
        firstName: true,
        lastName: true,
        designation: true,
        photoUrl: true,
        department: { select: { id: true, name: true } },
      },
    }),
    db.holiday.findFirst({ where: { date: day }, select: { name: true } }),
  ]);
  if (staffRows.length === 0) return [];

  const attendance = await db.staffAttendance.findMany({
    where: { date: day, staffId: { in: staffRows.map((s) => s.id) } },
  });
  const byStaff = new Map(attendance.map((a) => [a.staffId, a]));

  return staffRows.map((s) => {
    const a = byStaff.get(s.id);
    return {
      staffId: s.id,
      employeeNo: s.employeeNo,
      firstName: s.firstName,
      lastName: s.lastName,
      designation: s.designation,
      photoUrl: s.photoUrl,
      departmentName: s.department?.name ?? null,
      // If no row exists and the date is a configured holiday, default to HOLIDAY
      status: a?.status ?? (holiday ? "HOLIDAY" : null),
      checkIn: a?.checkIn ?? null,
      checkOut: a?.checkOut ?? null,
      notes: a?.notes ?? (holiday ? holiday.name : null),
    };
  });
}

export async function bulkMarkStaffAttendance(input: BulkStaffMarkInput, markedById?: string) {
  const day = dayOnly(input.date);
  const staffIds = input.records.map((r) => r.staffId);

  // Two roundtrips instead of N upserts:
  //   1. delete every existing row for these staff on this date
  //   2. insert all the new rows in one createMany
  // Wrapped in a transaction with a generous timeout so it survives slow
  // long-haul DBs (e.g. Neon us-east-1 from India).
  await db.$transaction(
    async (tx) => {
      await tx.staffAttendance.deleteMany({
        where: { date: day, staffId: { in: staffIds } },
      });

      await tx.staffAttendance.createMany({
        data: input.records.map((r) => ({
          staffId: r.staffId,
          date: day,
          status: r.status as StaffAttendanceStatus,
          checkIn: r.checkIn,
          checkOut: r.checkOut,
          notes: r.notes ?? null,
          markedById: markedById ?? null,
        })),
        skipDuplicates: true,
      });
    },
    { timeout: 30_000, maxWait: 30_000 },
  );

  await recordAudit({
    action: "staff_attendance.bulk_mark",
    entity: "StaffAttendance",
    after: { date: day.toISOString().slice(0, 10), count: input.records.length },
  });
}

export async function getStaffMonth(staffId: string, year: number, monthZero: number) {
  const start = new Date(Date.UTC(year, monthZero, 1));
  const end = new Date(Date.UTC(year, monthZero + 1, 0));
  return db.staffAttendance.findMany({
    where: { staffId, date: { gte: start, lte: end } },
    orderBy: { date: "asc" },
  });
}

export type MonthSummary = {
  present: number;
  absent: number;
  halfDay: number;
  onLeave: number;
  holiday: number;
  marked: number;
  workingDaysCount: number;
  presentEquivalent: number;
};

export function summariseMonth(rows: { status: StaffAttendanceStatus }[]): MonthSummary {
  const s: MonthSummary = {
    present: 0,
    absent: 0,
    halfDay: 0,
    onLeave: 0,
    holiday: 0,
    marked: rows.length,
    workingDaysCount: 0,
    presentEquivalent: 0,
  };
  for (const r of rows) {
    if (r.status === "PRESENT") s.present++;
    else if (r.status === "ABSENT") s.absent++;
    else if (r.status === "HALF_DAY") s.halfDay++;
    else if (r.status === "ON_LEAVE") s.onLeave++;
    else if (r.status === "HOLIDAY") s.holiday++;
  }
  s.workingDaysCount = s.marked - s.holiday;
  s.presentEquivalent = s.present + s.halfDay * 0.5;
  return s;
}

/**
 * Aggregate over a date range, returning per-staff counts.
 */
export async function getAttendanceSummaryForRange(from: Date, to: Date) {
  const start = dayOnly(from);
  const end = dayOnly(to);

  const grouped = await db.staffAttendance.groupBy({
    by: ["staffId", "status"],
    where: { date: { gte: start, lte: end } },
    _count: { _all: true },
  });

  const map = new Map<string, { present: number; absent: number; halfDay: number; onLeave: number; holiday: number }>();
  for (const g of grouped) {
    const cur = map.get(g.staffId) ?? { present: 0, absent: 0, halfDay: 0, onLeave: 0, holiday: 0 };
    if (g.status === "PRESENT") cur.present = g._count._all;
    else if (g.status === "ABSENT") cur.absent = g._count._all;
    else if (g.status === "HALF_DAY") cur.halfDay = g._count._all;
    else if (g.status === "ON_LEAVE") cur.onLeave = g._count._all;
    else if (g.status === "HOLIDAY") cur.holiday = g._count._all;
    map.set(g.staffId, cur);
  }
  return map;
}

// workingDaysInMonth is now provided by @/server/workday/service so it can
// factor in configured holidays and weekly-off patterns. Re-exported here for
// backwards compatibility with existing callers.
export { workingDaysInMonth } from "@/server/workday/service";
