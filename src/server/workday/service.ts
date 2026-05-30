import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const HOLIDAY_TYPES = [
  "GAZETTED",
  "RESTRICTED",
  "LOCAL",
  "SCHOOL",
  "OTHER",
] as const;

export const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const holidaySchema = z.object({
  date: z.coerce.date(),
  name: z.string().trim().min(2, "Name is required").max(120),
  type: z.enum(HOLIDAY_TYPES).default("GAZETTED"),
  description: z.string().trim().max(500).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export const calendarSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  weeklyOffs: z.array(z.enum(WEEKDAYS)),
  totalWorkingDays: z.coerce.number().int().min(0).max(366).optional().nullable(),
});

export type HolidayInput = z.infer<typeof holidaySchema>;
export type CalendarInput = z.infer<typeof calendarSchema>;

function dayOnly(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

// ─── Holidays ────────────────────────────────────────────────────────────

export async function listHolidays(year: number) {
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));
  return db.holiday.findMany({
    where: { date: { gte: start, lte: end } },
    orderBy: { date: "asc" },
  });
}

export async function createHoliday(input: HolidayInput) {
  const created = await db.holiday.create({
    data: {
      date: dayOnly(input.date),
      name: input.name,
      type: input.type,
      description: input.description ?? null,
    },
  });
  await recordAudit({
    action: "holiday.create",
    entity: "Holiday",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteHoliday(id: string) {
  const before = await db.holiday.findUnique({ where: { id } });
  if (!before) throw new Error("Holiday not found");
  await db.holiday.delete({ where: { id } });
  await recordAudit({
    action: "holiday.delete",
    entity: "Holiday",
    entityId: id,
    before,
  });
}

// ─── Calendar (year config) ──────────────────────────────────────────────

export async function getCalendar(year: number) {
  return db.workdayCalendar.findUnique({ where: { year } });
}

export async function upsertCalendar(input: CalendarInput) {
  const before = await db.workdayCalendar.findUnique({ where: { year: input.year } });
  const data = {
    year: input.year,
    weeklyOffs: input.weeklyOffs as unknown as object,
    totalWorkingDays: input.totalWorkingDays ?? null,
  };
  const result = await db.workdayCalendar.upsert({
    where: { year: input.year },
    update: data,
    create: data,
  });
  await recordAudit({
    action: before ? "workday_calendar.update" : "workday_calendar.create",
    entity: "WorkdayCalendar",
    entityId: result.id,
    before: before ?? undefined,
    after: result,
  });
  return result;
}

// ─── Helpers used by attendance + payroll ────────────────────────────────

export function weekdayShort(date: Date): Weekday {
  return WEEKDAYS[date.getUTCDay()]!;
}

/**
 * Compute working days for a given month, factoring in weekly offs from the
 * year calendar and holidays in the holidays table.
 * Falls back to "all days except Sunday" if no calendar is configured.
 */
export async function workingDaysInMonth(year: number, monthZero: number): Promise<number> {
  const [calendar, holidays] = await Promise.all([
    getCalendar(year),
    db.holiday.findMany({
      where: {
        date: {
          gte: new Date(Date.UTC(year, monthZero, 1)),
          lte: new Date(Date.UTC(year, monthZero + 1, 0)),
        },
      },
      select: { date: true },
    }),
  ]);

  const offs = (calendar?.weeklyOffs as unknown as Weekday[] | null) ?? ["SUN"];
  const holidaySet = new Set(
    holidays.map((h) => new Date(h.date).toISOString().slice(0, 10)),
  );

  const last = new Date(year, monthZero + 1, 0).getDate();
  let days = 0;
  for (let d = 1; d <= last; d++) {
    const dt = new Date(Date.UTC(year, monthZero, d));
    const wd = weekdayShort(dt);
    if (offs.includes(wd)) continue;
    const iso = dt.toISOString().slice(0, 10);
    if (holidaySet.has(iso)) continue;
    days++;
  }
  return days;
}

export async function getHolidaySetForRange(start: Date, end: Date) {
  const rows = await db.holiday.findMany({
    where: { date: { gte: start, lte: end } },
    select: { date: true },
  });
  return new Set(rows.map((r) => new Date(r.date).toISOString().slice(0, 10)));
}

export async function isHoliday(date: Date) {
  const day = dayOnly(date);
  const row = await db.holiday.findFirst({ where: { date: day } });
  return Boolean(row);
}
