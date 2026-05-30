import { z } from "zod";
import type { Prisma, RemarkSubject, RemarkType } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const remarkTypes = ["POSITIVE", "NEUTRAL", "CONCERN", "DISCIPLINARY"] as const;
export const remarkSubjects = [
  "ACADEMIC", "BEHAVIOR", "ATTENDANCE", "HOMEWORK", "PARTICIPATION", "HEALTH", "OTHER",
] as const;

export const remarkSchema = z.object({
  studentId: z.string().min(1),
  givenById: z.string().optional().nullable(),
  type: z.enum(remarkTypes).default("NEUTRAL"),
  subject: z.enum(remarkSubjects).default("BEHAVIOR"),
  title: z.string().trim().min(1).max(200),
  message: z.string().min(2).max(2000),
  date: z.string().min(1),
  isPrivate: z.boolean().default(false),
  parentNotified: z.boolean().default(false),
  followUpOn: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
});

export type RemarkInput = z.infer<typeof remarkSchema>;

export async function listRemarks(params: {
  studentId?: string;
  type?: RemarkType;
  subject?: RemarkSubject;
  q?: string;
} = {}) {
  const where: Prisma.RemarkWhereInput = {};
  if (params.studentId) where.studentId = params.studentId;
  if (params.type) where.type = params.type;
  if (params.subject) where.subject = params.subject;
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { message: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.remark.findMany({
    where,
    orderBy: { date: "desc" },
    take: 300,
  });
}

export async function createRemark(input: RemarkInput) {
  const created = await db.remark.create({
    data: {
      studentId: input.studentId,
      givenById: input.givenById ?? null,
      type: input.type as RemarkType,
      subject: input.subject as RemarkSubject,
      title: input.title.trim(),
      message: input.message.trim(),
      date: new Date(`${input.date}T00:00:00.000Z`),
      isPrivate: input.isPrivate,
      parentNotified: input.parentNotified,
      followUpOn: input.followUpOn ? new Date(`${input.followUpOn}T00:00:00.000Z`) : null,
    },
  });
  await recordAudit({
    action: "remark.create",
    entity: "Remark",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateRemark(id: string, input: RemarkInput) {
  const before = await db.remark.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.remark.update({
    where: { id },
    data: {
      studentId: input.studentId,
      type: input.type as RemarkType,
      subject: input.subject as RemarkSubject,
      title: input.title.trim(),
      message: input.message.trim(),
      date: new Date(`${input.date}T00:00:00.000Z`),
      isPrivate: input.isPrivate,
      parentNotified: input.parentNotified,
      followUpOn: input.followUpOn ? new Date(`${input.followUpOn}T00:00:00.000Z`) : null,
    },
  });
  await recordAudit({
    action: "remark.update",
    entity: "Remark",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteRemark(id: string) {
  const before = await db.remark.findUnique({ where: { id } });
  if (!before) return;
  await db.remark.delete({ where: { id } });
  await recordAudit({
    action: "remark.delete",
    entity: "Remark",
    entityId: id,
    before,
  });
}

export async function remarkStats() {
  const [total, positive, concern, disciplinary, followUpDue] = await Promise.all([
    db.remark.count(),
    db.remark.count({ where: { type: "POSITIVE" } }),
    db.remark.count({ where: { type: "CONCERN" } }),
    db.remark.count({ where: { type: "DISCIPLINARY" } }),
    db.remark.count({
      where: { followUpOn: { gte: new Date(), lte: new Date(Date.now() + 7 * 86400_000) } },
    }),
  ]);
  return { total, positive, concern, disciplinary, followUpDue };
}
