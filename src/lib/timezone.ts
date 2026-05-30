/**
 * Timezone-aware time helpers.
 *
 * Every place in the system that compares "now" against a wall-clock string
 * like Shift.startTime ("09:00") or Period.startTime ("10:30") must go
 * through this module. The school's IANA timezone lives on
 * `SchoolSettings.timezone` (default "Asia/Kolkata"); we never assume the
 * server runs in that timezone.
 *
 * Why: the punch service previously used `new Date().getUTCHours()` to derive
 * the check-in HH:MM. On a UTC server with an IST staff member, that recorded
 * 5.5 hours earlier than wall-clock, which then compared incorrectly against
 * shift start times stored as local strings. Result: every punch looked late.
 *
 * All exports are pure — they never touch the DB themselves. Callers fetch
 * the school's timezone via getSchoolTimezone() (cached per request).
 */
import { cache } from "react";
import { db } from "@/lib/db";

const DEFAULT_TZ = "Asia/Kolkata";

/** Per-request cached lookup of the school's timezone. */
export const getSchoolTimezone = cache(async (): Promise<string> => {
  const s = await db.schoolSettings.findFirst({ select: { timezone: true } });
  return s?.timezone || DEFAULT_TZ;
});

export type WallClockParts = {
  year: number;
  month: number;     // 1-12
  day: number;       // 1-31
  hour: number;      // 0-23
  minute: number;    // 0-59
  second: number;
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sunday
  /** Pre-formatted "HH:MM" in the target timezone. */
  hhmm: string;
};

/**
 * Compute wall-clock parts for an instant in a specific IANA timezone.
 * Uses Intl.DateTimeFormat — no extra dependency, ICU-backed, correct on
 * every JS runtime that ships with full-icu (Node 18+ does).
 */
export function partsInTz(instant: Date, tz: string): WallClockParts {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hour12: false,
  });
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(instant)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  // Intl returns hour="24" at midnight in some locales — normalise to 0.
  let hour = parseInt(map.hour ?? "0", 10);
  if (hour === 24) hour = 0;
  const weekdayMap: Record<string, WallClockParts["weekday"]> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  const weekday = weekdayMap[map.weekday ?? "Sun"] ?? 0;
  return {
    year: parseInt(map.year ?? "0", 10),
    month: parseInt(map.month ?? "0", 10),
    day: parseInt(map.day ?? "0", 10),
    hour,
    minute: parseInt(map.minute ?? "0", 10),
    second: parseInt(map.second ?? "0", 10),
    weekday,
    hhmm: `${String(hour).padStart(2, "0")}:${String(parseInt(map.minute ?? "0", 10)).padStart(2, "0")}`,
  };
}

/**
 * Minutes since midnight in the target timezone for the given instant.
 * Useful for comparing against a Shift.startTime "09:30" by parsing the
 * target as minutes too.
 */
export function minutesSinceMidnight(instant: Date, tz: string): number {
  const p = partsInTz(instant, tz);
  return p.hour * 60 + p.minute;
}

/** Parse a "HH:MM" wall-clock string to minutes since midnight. */
export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Build a "date-only" Date in UTC that represents the *calendar day* the
 * instant falls on **in the target timezone**. This is what every per-day
 * unique key (StaffAttendance.staffId_date, Punch.timestamp normalised
 * to a day, etc.) should hash on, so a punch at 11:59 PM IST stays on
 * today (not tomorrow UTC).
 */
export function dayKeyInTz(instant: Date, tz: string): Date {
  const p = partsInTz(instant, tz);
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}
