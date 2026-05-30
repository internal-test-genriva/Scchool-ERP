import { z } from "zod";
import type { AttendanceStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getActiveAcademicYear } from "@/server/academic-year/service";

export const attendanceStatusOptions = [
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
] as const;

export const markRecordSchema = z.object({
  studentId: z.string().min(1),
  status: z.enum(attendanceStatusOptions),
  remark: z.string().max(200).optional().nullable(),
});

export const bulkMarkSchema = z.object({
  sectionId: z.string().min(1),
  date: z.coerce.date(),
  records: z.array(markRecordSchema).min(1),
});

export type BulkMarkInput = z.infer<typeof bulkMarkSchema>;

/** Zero-pad a Date to midnight UTC for `@db.Date` columns. */
function dayOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Returns the roster of students enrolled in a section for the active year,
 * each annotated with their attendance status for the given date (or null).
 */
export async function getSectionAttendance(sectionId: string, date: Date) {
  const day = dayOnly(date);
  const enrollments = await db.studentEnrollment.findMany({
    where: { sectionId },
    include: {
      student: {
        select: {
          id: true,
          admissionNo: true,
          rollNo: true,
          firstName: true,
          lastName: true,
          photoUrl: true,
          deletedAt: true,
        },
      },
    },
    orderBy: [{ rollNo: "asc" }, { student: { firstName: "asc" } }],
  });

  const studentIds = enrollments
    .filter((e) => !e.student.deletedAt)
    .map((e) => e.student.id);

  const existing = await db.attendance.findMany({
    where: {
      studentId: { in: studentIds },
      date: day,
    },
  });

  const byStudent = new Map(existing.map((a) => [a.studentId, a]));

  return enrollments
    .filter((e) => !e.student.deletedAt)
    .map((e) => {
      const a = byStudent.get(e.student.id);
      return {
        studentId: e.student.id,
        admissionNo: e.student.admissionNo,
        rollNo: e.rollNo ?? e.student.rollNo,
        firstName: e.student.firstName,
        lastName: e.student.lastName,
        photoUrl: e.student.photoUrl,
        status: (a?.status ?? null) as AttendanceStatus | null,
        remark: a?.remark ?? null,
      };
    });
}

/** Upsert attendance for many students in one section, on a given date. */
export async function bulkMarkAttendance(input: BulkMarkInput) {
  const activeYear = await getActiveAcademicYear();
  if (!activeYear) throw new Error("No active academic year");

  const day = dayOnly(input.date);

  // Validate the section belongs to the active year
  const section = await db.section.findUnique({
    where: { id: input.sectionId },
    select: { id: true, academicYearId: true, name: true, class: { select: { name: true } } },
  });
  if (!section) throw new Error("Section not found");
  if (section.academicYearId !== activeYear.id) {
    throw new Error("Section is not in the active academic year");
  }

  await db.$transaction(
    input.records.map((r) =>
      db.attendance.upsert({
        where: {
          studentId_date: { studentId: r.studentId, date: day },
        },
        update: { status: r.status, remark: r.remark ?? null },
        create: {
          studentId: r.studentId,
          date: day,
          status: r.status,
          remark: r.remark ?? null,
          academicYearId: activeYear.id,
        },
      }),
    ),
  );

  await recordAudit({
    action: "attendance.mark",
    entity: "Section",
    entityId: input.sectionId,
    after: {
      date: day.toISOString().slice(0, 10),
      section: `${section.class.name} · ${section.name}`,
      count: input.records.length,
    },
  });
}

/** All attendance rows for a student between two dates (inclusive). */
export async function getStudentAttendanceRange(
  studentId: string,
  start: Date,
  end: Date,
) {
  return db.attendance.findMany({
    where: {
      studentId,
      date: { gte: dayOnly(start), lte: dayOnly(end) },
    },
    select: { date: true, status: true, remark: true },
    orderBy: { date: "asc" },
  });
}

/**
 * Section-level summary: % attendance per student over a date range, used
 * by the admin defaulter view. Only counts ACTIVE students.
 */
export async function getSectionSummary(
  sectionId: string,
  start: Date,
  end: Date,
) {
  const startDay = dayOnly(start);
  const endDay = dayOnly(end);

  const enrollments = await db.studentEnrollment.findMany({
    where: { sectionId },
    include: {
      student: {
        select: {
          id: true,
          admissionNo: true,
          rollNo: true,
          firstName: true,
          lastName: true,
          deletedAt: true,
          status: true,
        },
      },
    },
    orderBy: [{ rollNo: "asc" }, { student: { firstName: "asc" } }],
  });

  const active = enrollments.filter(
    (e) => !e.student.deletedAt && e.student.status === "ACTIVE",
  );
  const studentIds = active.map((e) => e.student.id);

  if (studentIds.length === 0) return [];

  const rows = await db.attendance.groupBy({
    by: ["studentId", "status"],
    where: {
      studentId: { in: studentIds },
      date: { gte: startDay, lte: endDay },
    },
    _count: true,
  });

  const tallies = new Map<
    string,
    { PRESENT: number; ABSENT: number; LATE: number; EXCUSED: number }
  >();
  for (const r of rows) {
    const cur = tallies.get(r.studentId) ?? {
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      EXCUSED: 0,
    };
    cur[r.status] = r._count;
    tallies.set(r.studentId, cur);
  }

  return active.map((e) => {
    const t = tallies.get(e.student.id) ?? {
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      EXCUSED: 0,
    };
    const marked = t.PRESENT + t.ABSENT + t.LATE + t.EXCUSED;
    const present = t.PRESENT + t.LATE; // LATE still counts as attended
    const pct = marked === 0 ? null : Math.round((present / marked) * 1000) / 10;
    return {
      studentId: e.student.id,
      admissionNo: e.student.admissionNo,
      rollNo: e.rollNo ?? e.student.rollNo,
      name: `${e.student.firstName} ${e.student.lastName}`,
      present: t.PRESENT,
      absent: t.ABSENT,
      late: t.LATE,
      excused: t.EXCUSED,
      marked,
      percent: pct,
    };
  });
}

/** Sections the current user is allowed to mark attendance for. */
export async function listMarkableSectionsForTeacher(staffId: string) {
  const activeYear = await getActiveAcademicYear();
  if (!activeYear) return [];

  const sections = await db.section.findMany({
    where: {
      academicYearId: activeYear.id,
      OR: [
        { classTeacherId: staffId },
        { periods: { some: { teacherId: staffId } } },
      ],
    },
    include: { class: true },
    orderBy: [{ class: { rank: "asc" } }, { name: "asc" }],
  });

  return sections.map((s) => ({
    id: s.id,
    name: s.name,
    classId: s.classId,
    className: s.class.name,
    label: `${s.class.name} · ${s.name}`,
    isClassTeacher: s.classTeacherId === staffId,
  }));
}

/** All sections in the active year — for the admin reports filter. */
export async function listAllSectionsActiveYear() {
  const activeYear = await getActiveAcademicYear();
  if (!activeYear) return [];
  const sections = await db.section.findMany({
    where: { academicYearId: activeYear.id },
    include: { class: true },
    orderBy: [{ class: { rank: "asc" } }, { name: "asc" }],
  });
  return sections.map((s) => ({
    id: s.id,
    name: s.name,
    classId: s.classId,
    className: s.class.name,
    label: `${s.class.name} · ${s.name}`,
  }));
}

/**
 * Resolve the Student row for a logged-in STUDENT user, or the children of a
 * PARENT user. Returns null if no profile is linked.
 */
export async function getStudentByUserId(userId: string) {
  return db.student.findUnique({
    where: { userId },
    select: { id: true, firstName: true, lastName: true, admissionNo: true },
  });
}

export type StudentRangeRow = Awaited<
  ReturnType<typeof getStudentAttendanceRange>
>[number];

export function summariseRange(rows: StudentRangeRow[]) {
  let present = 0,
    absent = 0,
    late = 0,
    excused = 0;
  for (const r of rows) {
    if (r.status === "PRESENT") present++;
    else if (r.status === "ABSENT") absent++;
    else if (r.status === "LATE") late++;
    else if (r.status === "EXCUSED") excused++;
  }
  const marked = present + absent + late + excused;
  const attended = present + late;
  return {
    present,
    absent,
    late,
    excused,
    marked,
    pct: marked === 0 ? null : Math.round((attended / marked) * 1000) / 10,
  };
}

export type SectionAttendanceRow = Awaited<
  ReturnType<typeof getSectionAttendance>
>[number];

// Re-export the Prisma type so pages can stay typed without importing Prisma.
export type { Prisma };
