import { z } from "zod";
import type { LectureAttendanceStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const lectureStatusOptions = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;

export const markLectureSchema = z.object({
  sectionId: z.string().min(1),
  subjectId: z.string().optional().nullable(),
  date: z.string().min(1),
  periodNumber: z.coerce.number().int().min(1).max(20),
  rows: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(lectureStatusOptions),
      remark: z.string().max(200).optional().nullable(),
    }),
  ),
});

export type MarkLectureInput = z.infer<typeof markLectureSchema>;

export async function listSectionsForDay() {
  return db.section.findMany({
    include: { class: true },
    orderBy: [{ class: { rank: "asc" } }, { name: "asc" }],
  });
}

export async function listSubjectsForSection(sectionId: string) {
  const section = await db.section.findUnique({
    where: { id: sectionId },
    select: { classId: true },
  });
  if (!section) return [];
  const rows = await db.classSubject.findMany({
    where: { classId: section.classId },
    include: { subject: true },
    orderBy: { subject: { name: "asc" } },
  });
  return rows.map((r) => r.subject);
}

export async function getLectureForSectionDate(
  sectionId: string,
  date: Date,
  periodNumber: number,
) {
  const enrollments = await db.studentEnrollment.findMany({
    where: { sectionId },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          admissionNo: true,
          rollNo: true,
          photoUrl: true,
          deletedAt: true,
          status: true,
        },
      },
    },
    orderBy: { student: { firstName: "asc" } },
  });

  const students = enrollments
    .map((e) => e.student)
    .filter((s) => !s.deletedAt && s.status === "ACTIVE");

  const existing = await db.lectureAttendance.findMany({
    where: {
      sectionId,
      date,
      periodNumber,
      studentId: { in: students.map((s) => s.id) },
    },
  });

  const byStudent = new Map(existing.map((r) => [r.studentId, r]));

  return {
    students,
    rows: students.map((s) => ({
      student: s,
      status: byStudent.get(s.id)?.status ?? null,
      remark: byStudent.get(s.id)?.remark ?? null,
    })),
  };
}

export async function bulkMarkLecture(input: MarkLectureInput) {
  const day = new Date(`${input.date}T00:00:00.000Z`);
  const studentIds = input.rows.map((r) => r.studentId);

  await db.$transaction(
    async (tx) => {
      await tx.lectureAttendance.deleteMany({
        where: {
          date: day,
          periodNumber: input.periodNumber,
          studentId: { in: studentIds },
        },
      });

      if (input.rows.length > 0) {
        await tx.lectureAttendance.createMany({
          data: input.rows.map((r) => ({
            sectionId: input.sectionId,
            subjectId: input.subjectId ?? null,
            studentId: r.studentId,
            date: day,
            periodNumber: input.periodNumber,
            status: r.status as LectureAttendanceStatus,
            remark: r.remark ?? null,
          })),
          skipDuplicates: true,
        });
      }
    },
    { timeout: 30_000, maxWait: 30_000 },
  );

  await recordAudit({
    action: "lecture_attendance.bulk_mark",
    entity: "LectureAttendance",
    after: {
      sectionId: input.sectionId,
      subjectId: input.subjectId,
      date: input.date,
      periodNumber: input.periodNumber,
      count: input.rows.length,
    },
  });

  return { marked: input.rows.length };
}

export async function listLectureForDay(date: Date) {
  return db.lectureAttendance.findMany({
    where: { date },
    include: {
      student: { select: { firstName: true, lastName: true, admissionNo: true } },
      section: { include: { class: true } },
      subject: true,
    },
    orderBy: [{ periodNumber: "asc" }, { sectionId: "asc" }],
  });
}

export async function summaryForStudent(studentId: string, from: Date, to: Date) {
  const rows = await db.lectureAttendance.findMany({
    where: { studentId, date: { gte: from, lte: to } },
    orderBy: [{ date: "asc" }, { periodNumber: "asc" }],
    include: { subject: true },
  });

  let present = 0;
  let absent = 0;
  let late = 0;
  let excused = 0;
  for (const r of rows) {
    if (r.status === "PRESENT") present++;
    else if (r.status === "ABSENT") absent++;
    else if (r.status === "LATE") late++;
    else if (r.status === "EXCUSED") excused++;
  }
  const total = rows.length;
  const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
  return { present, absent, late, excused, total, pct, rows };
}
