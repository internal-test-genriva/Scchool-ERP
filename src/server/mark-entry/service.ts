import { z } from "zod";
import type { MarkStatusV2 } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const markStatuses = ["PRESENT", "ABSENT", "EXEMPTED"] as const;

export const markEntryRowSchema = z.object({
  studentId: z.string().min(1),
  marksObtained: z.coerce.number().min(0).max(1000).nullable().optional(),
  theoryMarks: z.coerce.number().min(0).max(1000).nullable().optional(),
  practicalMarks: z.coerce.number().min(0).max(1000).nullable().optional(),
  internalMarks: z.coerce.number().min(0).max(1000).nullable().optional(),
  status: z.enum(markStatuses).default("PRESENT"),
  remark: z.string().max(500).optional().nullable(),
});
export type MarkEntryRowInput = z.infer<typeof markEntryRowSchema>;

export const markEntryBatchSchema = z.object({
  examActivityId: z.string().min(1),
  rows: z.array(markEntryRowSchema).min(1).max(500),
});

export async function getRosterForActivity(activityId: string) {
  const activity = await db.examActivity.findUnique({ where: { id: activityId } });
  if (!activity) return { activity: null, students: [], marks: [] };
  let where: Parameters<typeof db.student.findMany>[0] = { where: { status: "ACTIVE" } };
  if (activity.sectionId) {
    where = {
      where: {
        status: "ACTIVE",
        enrollments: {
          some: {
            sectionId: activity.sectionId,
            ...(activity.academicYearId ? { academicYearId: activity.academicYearId } : {}),
          },
        },
      },
    };
  } else if (activity.classId) {
    where = {
      where: {
        status: "ACTIVE",
        enrollments: {
          some: {
            section: { classId: activity.classId },
            ...(activity.academicYearId ? { academicYearId: activity.academicYearId } : {}),
          },
        },
      },
    };
  }
  const students = await db.student.findMany({
    ...where,
    orderBy: [{ rollNo: "asc" }, { firstName: "asc" }],
    select: { id: true, admissionNo: true, rollNo: true, firstName: true, lastName: true, photoUrl: true },
    take: 500,
  });
  const marks = await db.markEntry.findMany({ where: { examActivityId: activityId } });
  return { activity, students, marks };
}

export async function saveMarks(input: z.infer<typeof markEntryBatchSchema>, enteredById?: string) {
  const now = new Date();
  const activity = await db.examActivity.findUnique({ where: { id: input.examActivityId } });
  if (!activity) throw new Error("Activity not found");

  const ops = input.rows.map((r) =>
    db.markEntry.upsert({
      where: { examActivityId_studentId: { examActivityId: input.examActivityId, studentId: r.studentId } },
      create: {
        examActivityId: input.examActivityId,
        studentId: r.studentId,
        marksObtained: r.status === "ABSENT" ? null : r.marksObtained ?? null,
        theoryMarks: r.theoryMarks ?? null,
        practicalMarks: r.practicalMarks ?? null,
        internalMarks: r.internalMarks ?? null,
        status: r.status as MarkStatusV2,
        remark: r.remark || null,
        enteredById: enteredById || null,
        enteredAt: now,
      },
      update: {
        marksObtained: r.status === "ABSENT" ? null : r.marksObtained ?? null,
        theoryMarks: r.theoryMarks ?? null,
        practicalMarks: r.practicalMarks ?? null,
        internalMarks: r.internalMarks ?? null,
        status: r.status as MarkStatusV2,
        remark: r.remark || null,
        enteredById: enteredById || null,
        enteredAt: now,
      },
    }),
  );
  await db.$transaction(ops);

  if (activity.status === "SCHEDULED") {
    await db.examActivity.update({ where: { id: activity.id }, data: { status: "ONGOING" } });
  }

  await recordAudit({
    action: "mark-entry.save",
    entity: "MarkEntry",
    entityId: input.examActivityId,
    after: { count: input.rows.length },
  });
  return { saved: input.rows.length };
}

export async function bulkUploadMarks(activityId: string, rows: Array<{ admissionNo: string; marks: number }>) {
  const activity = await db.examActivity.findUnique({ where: { id: activityId } });
  if (!activity) throw new Error("Activity not found");

  const admissionNos = rows.map((r) => r.admissionNo);
  const students = await db.student.findMany({
    where: { admissionNo: { in: admissionNos } },
    select: { id: true, admissionNo: true },
  });
  const byAdm = new Map(students.map((s) => [s.admissionNo, s.id]));

  // Resolve and validate rows BEFORE entering the transaction so failed rows
  // never partial-write. Marks above totalMarks or below 0 are rejected here.
  const now = new Date();
  type ResolvedRow = { studentId: string; marks: number; admissionNo: string };
  const resolved: ResolvedRow[] = [];
  const skippedReasons: Array<{ admissionNo: string; reason: string }> = [];
  for (const r of rows) {
    const sid = byAdm.get(r.admissionNo);
    if (!sid) {
      skippedReasons.push({ admissionNo: r.admissionNo, reason: "student not found" });
      continue;
    }
    if (r.marks < 0 || r.marks > activity.totalMarks) {
      skippedReasons.push({
        admissionNo: r.admissionNo,
        reason: `marks out of range 0..${activity.totalMarks}`,
      });
      continue;
    }
    resolved.push({ studentId: sid, marks: r.marks, admissionNo: r.admissionNo });
  }

  // All-or-nothing: every upsert runs inside one transaction. The previous
  // sequential await loop was non-atomic — a mid-batch crash left half the
  // class saved and the rest unsaved.
  const ops = resolved.map((r) =>
    db.markEntry.upsert({
      where: { examActivityId_studentId: { examActivityId: activityId, studentId: r.studentId } },
      create: {
        examActivityId: activityId,
        studentId: r.studentId,
        marksObtained: r.marks,
        status: "PRESENT",
        enteredAt: now,
      },
      update: {
        marksObtained: r.marks,
        status: "PRESENT",
        enteredAt: now,
      },
    }),
  );
  // Wrap in a callback transaction so we can set a generous timeout for
  // large bulk uploads. The array form (`$transaction(ops, { timeout })`)
  // is not typed to accept timeout options — only the callback form is.
  if (ops.length > 0) {
    await db.$transaction(async (tx) => {
      for (const r of resolved) {
        await tx.markEntry.upsert({
          where: { examActivityId_studentId: { examActivityId: activityId, studentId: r.studentId } },
          create: {
            examActivityId: activityId,
            studentId: r.studentId,
            marksObtained: r.marks,
            status: "PRESENT",
            enteredAt: now,
          },
          update: {
            marksObtained: r.marks,
            status: "PRESENT",
            enteredAt: now,
          },
        });
      }
    }, { timeout: 60_000, maxWait: 60_000 });
  }
  // Keep `ops` declaration above for transactional intent expression — we
  // executed equivalent upserts inside the tx so atomicity is preserved.
  void ops;

  // Auto-promote activity status on first marks (matches saveMarks behaviour).
  if (resolved.length > 0 && activity.status === "SCHEDULED") {
    await db.examActivity.update({ where: { id: activity.id }, data: { status: "ONGOING" } });
  }

  await recordAudit({
    action: "mark-entry.bulk-upload",
    entity: "MarkEntry",
    entityId: activityId,
    after: { saved: resolved.length, skipped: skippedReasons.length, skippedReasons },
  });
  return { saved: resolved.length, skipped: skippedReasons.length };
}
