import { z } from "zod";
import type { HomeworkStatus, HomeworkSubmissionStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const homeworkStatuses = ["DRAFT", "PUBLISHED", "CLOSED"] as const;
export const submissionStatuses = ["PENDING", "SUBMITTED", "GRADED", "RETURNED"] as const;

export const homeworkSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().min(2).max(4000),
  instructions: z.string().max(4000).optional().nullable(),
  sectionId: z.string().min(1),
  subjectId: z.string().optional().nullable(),
  assignedById: z.string().optional().nullable(),
  dueDate: z.string().min(1),
  maxScore: z.coerce.number().int().min(1).max(1000).default(100),
  attachmentUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  allowLateSubmission: z.boolean().default(false),
  status: z.enum(homeworkStatuses).default("PUBLISHED"),
});

export type HomeworkInput = z.infer<typeof homeworkSchema>;

export async function listHomework(params: {
  q?: string;
  sectionId?: string;
  subjectId?: string;
  status?: HomeworkStatus;
} = {}) {
  const where: Prisma.HomeworkWhereInput = {};
  if (params.sectionId) where.sectionId = params.sectionId;
  if (params.subjectId) where.subjectId = params.subjectId;
  if (params.status) where.status = params.status;
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.homework.findMany({
    where,
    include: { _count: { select: { submissions: true } } },
    orderBy: { dueDate: "desc" },
    take: 200,
  });
}

export async function getHomework(id: string) {
  return db.homework.findUnique({
    where: { id },
    include: {
      submissions: {
        orderBy: { submittedAt: "desc" },
      },
    },
  });
}

export async function createHomework(input: HomeworkInput) {
  const created = await db.homework.create({
    data: {
      title: input.title.trim(),
      description: input.description.trim(),
      instructions: input.instructions ?? null,
      sectionId: input.sectionId,
      subjectId: input.subjectId ?? null,
      assignedById: input.assignedById ?? null,
      dueDate: new Date(`${input.dueDate}T23:59:59.000Z`),
      maxScore: input.maxScore,
      attachmentUrl: input.attachmentUrl ?? null,
      allowLateSubmission: input.allowLateSubmission,
      status: input.status as HomeworkStatus,
    },
  });
  await recordAudit({
    action: "homework.create",
    entity: "Homework",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateHomework(id: string, input: HomeworkInput) {
  const before = await db.homework.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.homework.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description.trim(),
      instructions: input.instructions ?? null,
      sectionId: input.sectionId,
      subjectId: input.subjectId ?? null,
      dueDate: new Date(`${input.dueDate}T23:59:59.000Z`),
      maxScore: input.maxScore,
      attachmentUrl: input.attachmentUrl ?? null,
      allowLateSubmission: input.allowLateSubmission,
      status: input.status as HomeworkStatus,
    },
  });
  await recordAudit({
    action: "homework.update",
    entity: "Homework",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteHomework(id: string) {
  const before = await db.homework.findUnique({ where: { id } });
  if (!before) return;
  await db.homework.delete({ where: { id } });
  await recordAudit({
    action: "homework.delete",
    entity: "Homework",
    entityId: id,
    before,
  });
}

export async function gradeSubmission(
  id: string,
  score: number,
  feedback?: string,
  gradedById?: string,
) {
  const before = await db.homeworkSubmission.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.homeworkSubmission.update({
    where: { id },
    data: {
      score,
      feedback: feedback ?? null,
      gradedAt: new Date(),
      gradedById: gradedById ?? null,
      status: "GRADED" as HomeworkSubmissionStatus,
    },
  });
  await recordAudit({
    action: "homework.grade",
    entity: "HomeworkSubmission",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function homeworkStats() {
  const [total, published, drafts, closed] = await Promise.all([
    db.homework.count(),
    db.homework.count({ where: { status: "PUBLISHED" } }),
    db.homework.count({ where: { status: "DRAFT" } }),
    db.homework.count({ where: { status: "CLOSED" } }),
  ]);
  const dueSoon = await db.homework.count({
    where: {
      status: "PUBLISHED",
      dueDate: { gte: new Date(), lte: new Date(Date.now() + 7 * 86400_000) },
    },
  });
  return { total, published, drafts, closed, dueSoon };
}
