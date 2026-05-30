import { z } from "zod";
import type { ExamActivityStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { cached } from "@/lib/cache";

export const examActivityStatuses = [
  "SCHEDULED", "ONGOING", "COMPLETED", "RESULT_PUBLISHED", "CANCELLED",
] as const;

export const examActivitySchema = z.object({
  name: z.string().trim().min(1).max(160),
  typeOfExamId: z.string().min(1),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  subjectId: z.string().optional().nullable(),
  patternId: z.string().optional().nullable(),
  academicYearId: z.string().optional().nullable(),
  examDate: z.string().min(1),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
  durationMin: z.coerce.number().int().min(1).max(1440).default(60),
  totalMarks: z.coerce.number().int().min(1).max(1000).default(100),
  passMarks: z.coerce.number().int().min(0).max(1000).default(33),
  room: z.string().max(80).optional().nullable(),
  invigilatorId: z.string().optional().nullable(),
  instructions: z.string().max(2000).optional().nullable(),
  status: z.enum(examActivityStatuses).default("SCHEDULED"),
});
export type ExamActivityInput = z.infer<typeof examActivitySchema>;

async function _listExamActivitiesImpl(params: {
  classId?: string;
  sectionId?: string;
  typeOfExamId?: string;
  status?: ExamActivityStatus;
  q?: string;
} = {}) {
  const where: Prisma.ExamActivityWhereInput = {};
  if (params.classId) where.classId = params.classId;
  if (params.sectionId) where.sectionId = params.sectionId;
  if (params.typeOfExamId) where.typeOfExamId = params.typeOfExamId;
  if (params.status) where.status = params.status;
  if (params.q) where.name = { contains: params.q, mode: "insensitive" };
  return db.examActivity.findMany({
    where,
    orderBy: [{ examDate: "desc" }, { name: "asc" }],
    include: {
      typeOfExam: { select: { id: true, name: true } },
      pattern: { select: { id: true, name: true } },
      _count: { select: { marks: true } },
    },
    take: 300,
  });
}

// Cached — drives Result module pages + Schedule's exam-calendar.
export const listExamActivities = cached(
  ["exam-activities:list"],
  ["exam-activity:list", "exam-activity"],
  _listExamActivitiesImpl,
);

export async function getExamActivity(id: string) {
  return db.examActivity.findUnique({
    where: { id },
    include: { typeOfExam: true, pattern: true },
  });
}

export async function createExamActivity(input: ExamActivityInput) {
  const created = await db.examActivity.create({
    data: {
      name: input.name.trim(),
      typeOfExamId: input.typeOfExamId,
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      subjectId: input.subjectId || null,
      patternId: input.patternId || null,
      academicYearId: input.academicYearId || null,
      examDate: new Date(`${input.examDate}T00:00:00.000Z`),
      startTime: input.startTime || null,
      endTime: input.endTime || null,
      durationMin: input.durationMin,
      totalMarks: input.totalMarks,
      passMarks: input.passMarks,
      room: input.room || null,
      invigilatorId: input.invigilatorId || null,
      instructions: input.instructions || null,
      status: input.status,
    },
  });
  await recordAudit({ action: "exam-activity.create", entity: "ExamActivity", entityId: created.id, after: created });
  return created;
}

export async function updateExamActivity(id: string, input: ExamActivityInput) {
  const before = await db.examActivity.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.examActivity.update({
    where: { id },
    data: {
      name: input.name.trim(),
      typeOfExamId: input.typeOfExamId,
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      subjectId: input.subjectId || null,
      patternId: input.patternId || null,
      academicYearId: input.academicYearId || null,
      examDate: new Date(`${input.examDate}T00:00:00.000Z`),
      startTime: input.startTime || null,
      endTime: input.endTime || null,
      durationMin: input.durationMin,
      totalMarks: input.totalMarks,
      passMarks: input.passMarks,
      room: input.room || null,
      invigilatorId: input.invigilatorId || null,
      instructions: input.instructions || null,
      status: input.status,
    },
  });
  await recordAudit({ action: "exam-activity.update", entity: "ExamActivity", entityId: id, before, after: updated });
  return updated;
}

export async function deleteExamActivity(id: string) {
  const before = await db.examActivity.findUnique({ where: { id } });
  if (!before) return;
  await db.examActivity.delete({ where: { id } });
  await recordAudit({ action: "exam-activity.delete", entity: "ExamActivity", entityId: id, before });
}

export async function setActivityStatus(id: string, status: ExamActivityStatus) {
  const before = await db.examActivity.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.examActivity.update({ where: { id }, data: { status } });
  await recordAudit({ action: "exam-activity.status", entity: "ExamActivity", entityId: id, before, after: updated });
  return updated;
}

export async function examActivityStats() {
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 86400_000);
  const [total, scheduled, completed, published, upcoming] = await Promise.all([
    db.examActivity.count(),
    db.examActivity.count({ where: { status: "SCHEDULED" } }),
    db.examActivity.count({ where: { status: "COMPLETED" } }),
    db.examActivity.count({ where: { status: "RESULT_PUBLISHED" } }),
    db.examActivity.count({ where: { examDate: { gte: now, lte: weekFromNow }, status: "SCHEDULED" } }),
  ]);
  return { total, scheduled, completed, published, upcoming };
}
