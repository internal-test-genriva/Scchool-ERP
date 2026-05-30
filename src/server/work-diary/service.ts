import { z } from "zod";
import type { Prisma, WorkDiaryStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const workDiaryStatuses = ["DRAFT", "SUBMITTED", "REVIEWED"] as const;

export const workDiarySchema = z.object({
  teacherId: z.string().min(1),
  date: z.string().min(1),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  subjectId: z.string().optional().nullable(),
  periodNumber: z.coerce.number().int().min(0).max(20).optional().nullable(),
  topicCovered: z.string().trim().min(1).max(1000),
  homeworkGiven: z.string().max(2000).optional().nullable(),
  observations: z.string().max(2000).optional().nullable(),
  status: z.enum(workDiaryStatuses).default("SUBMITTED"),
  reviewerId: z.string().optional().nullable(),
  reviewNote: z.string().max(1000).optional().nullable(),
});
export type WorkDiaryInput = z.infer<typeof workDiarySchema>;

function toDate(s: string) { return new Date(`${s}T00:00:00.000Z`); }

export async function listWorkDiary(params: {
  teacherId?: string; classId?: string; sectionId?: string;
  status?: WorkDiaryStatus; from?: string; to?: string; q?: string;
} = {}) {
  const where: Prisma.WorkDiaryWhereInput = {};
  if (params.teacherId) where.teacherId = params.teacherId;
  if (params.classId) where.classId = params.classId;
  if (params.sectionId) where.sectionId = params.sectionId;
  if (params.status) where.status = params.status;
  if (params.q) where.topicCovered = { contains: params.q, mode: "insensitive" };
  if (params.from || params.to) {
    where.date = {};
    if (params.from) (where.date as Prisma.DateTimeFilter).gte = toDate(params.from);
    if (params.to) (where.date as Prisma.DateTimeFilter).lte = toDate(params.to);
  }
  return db.workDiary.findMany({ where, orderBy: { date: "desc" }, take: 300 });
}

export async function createWorkDiary(input: WorkDiaryInput) {
  const created = await db.workDiary.create({
    data: {
      teacherId: input.teacherId,
      date: toDate(input.date),
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      subjectId: input.subjectId || null,
      periodNumber: input.periodNumber ?? null,
      topicCovered: input.topicCovered.trim(),
      homeworkGiven: input.homeworkGiven || null,
      observations: input.observations || null,
      status: input.status,
      reviewerId: input.reviewerId || null,
      reviewNote: input.reviewNote || null,
      reviewedAt: input.status === "REVIEWED" ? new Date() : null,
    },
  });
  await recordAudit({ action: "work-diary.create", entity: "WorkDiary", entityId: created.id, after: created });
  return created;
}

export async function updateWorkDiary(id: string, input: WorkDiaryInput) {
  const before = await db.workDiary.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.workDiary.update({
    where: { id },
    data: {
      teacherId: input.teacherId,
      date: toDate(input.date),
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      subjectId: input.subjectId || null,
      periodNumber: input.periodNumber ?? null,
      topicCovered: input.topicCovered.trim(),
      homeworkGiven: input.homeworkGiven || null,
      observations: input.observations || null,
      status: input.status,
      reviewerId: input.reviewerId || null,
      reviewNote: input.reviewNote || null,
      reviewedAt: input.status === "REVIEWED" ? new Date() : before.reviewedAt,
    },
  });
  await recordAudit({ action: "work-diary.update", entity: "WorkDiary", entityId: id, before, after: updated });
  return updated;
}

export async function deleteWorkDiary(id: string) {
  const before = await db.workDiary.findUnique({ where: { id } });
  if (!before) return;
  await db.workDiary.delete({ where: { id } });
  await recordAudit({ action: "work-diary.delete", entity: "WorkDiary", entityId: id, before });
}

export async function workDiaryStats() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [total, submitted, reviewed, drafts, thisMonth] = await Promise.all([
    db.workDiary.count(),
    db.workDiary.count({ where: { status: "SUBMITTED" } }),
    db.workDiary.count({ where: { status: "REVIEWED" } }),
    db.workDiary.count({ where: { status: "DRAFT" } }),
    db.workDiary.count({ where: { date: { gte: monthStart } } }),
  ]);
  return { total, submitted, reviewed, drafts, thisMonth };
}
