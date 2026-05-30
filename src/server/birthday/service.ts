import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

// Birthdays per day, derived from Student.dob, with optional wish log entry.

function pad2(n: number) { return String(n).padStart(2, "0"); }

export async function listBirthdaysForDay(date: Date) {
  // Postgres-friendly: filter on extracted month/day via raw SQL.
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();

  // Use raw query because Prisma doesn't expose EXTRACT directly in a portable way.
  const rows = await db.$queryRawUnsafe<
    Array<{
      id: string;
      firstName: string;
      lastName: string;
      admissionNo: string;
      photoUrl: string | null;
      dob: Date;
    }>
  >(`
    SELECT id, "firstName", "lastName", "admissionNo", "photoUrl", dob
    FROM "Student"
    WHERE "deletedAt" IS NULL
      AND status = 'ACTIVE'
      AND dob IS NOT NULL
      AND EXTRACT(MONTH FROM dob) = ${month}
      AND EXTRACT(DAY FROM dob) = ${day}
    ORDER BY "firstName" ASC
  `);

  const year = date.getUTCFullYear();
  const wished = await db.birthdayWish.findMany({
    where: { year, studentId: { in: rows.map((r) => r.id) } },
  });
  const wishedSet = new Set(wished.map((w) => w.studentId));

  return rows.map((r) => {
    const age = year - new Date(r.dob).getUTCFullYear();
    return { ...r, age, wished: wishedSet.has(r.id) };
  });
}

export async function listUpcomingBirthdays(date: Date, daysAhead = 7) {
  const items: Array<{ date: string; students: Awaited<ReturnType<typeof listBirthdaysForDay>> }> = [];
  for (let i = 1; i <= daysAhead; i++) {
    const d = new Date(date);
    d.setUTCDate(d.getUTCDate() + i);
    const students = await listBirthdaysForDay(d);
    if (students.length > 0) {
      items.push({
        date: `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
        students,
      });
    }
  }
  return items;
}

export async function logWish(studentId: string, message?: string, sentVia?: string) {
  const year = new Date().getUTCFullYear();
  const wish = await db.birthdayWish.upsert({
    where: { studentId_year: { studentId, year } },
    update: { message: message ?? null, sentVia: sentVia ?? "INAPP" },
    create: {
      studentId,
      year,
      message: message ?? null,
      sentVia: sentVia ?? "INAPP",
    },
  });
  await recordAudit({
    action: "birthday.wish",
    entity: "BirthdayWish",
    entityId: wish.id,
    after: wish,
  });
  return wish;
}

export async function birthdayStatsForMonth(year: number, month: number) {
  const rows = await db.$queryRawUnsafe<Array<{ count: number }>>(`
    SELECT COUNT(*)::int AS count
    FROM "Student"
    WHERE "deletedAt" IS NULL
      AND status = 'ACTIVE'
      AND dob IS NOT NULL
      AND EXTRACT(MONTH FROM dob) = ${month}
  `);
  void year;
  return rows[0]?.count ?? 0;
}
