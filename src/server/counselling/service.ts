import { z } from "zod";
import type { CounsellingSeverity, CounsellingType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const counsellingTypes = ["ACADEMIC", "BEHAVIORAL", "EMOTIONAL", "CAREER", "PARENT_MEETING", "OTHER"] as const;
export const counsellingSeverities = ["LOW", "MEDIUM", "HIGH"] as const;

export const counsellingCreateSchema = z.object({
  studentId: z.string().min(1),
  counsellorId: z.string().optional().nullable(),
  date: z.string().min(1),
  type: z.enum(counsellingTypes),
  severity: z.enum(counsellingSeverities).default("LOW"),
  topic: z.string().min(2).max(200),
  observation: z.string().min(2).max(2000),
  recommendation: z.string().max(2000).optional().nullable(),
  followUpOn: z.string().optional().nullable(),
  isConfidential: z.boolean().default(true),
});

export type CounsellingCreateInput = z.infer<typeof counsellingCreateSchema>;

export async function listSessions(params: { studentId?: string; type?: CounsellingType; severity?: CounsellingSeverity } = {}) {
  const where: Prisma.CounsellingSessionWhereInput = {};
  if (params.studentId) where.studentId = params.studentId;
  if (params.type) where.type = params.type;
  if (params.severity) where.severity = params.severity;
  return db.counsellingSession.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          admissionNo: true,
          photoUrl: true,
        },
      },
      counsellor: { select: { firstName: true, lastName: true } },
    },
    orderBy: { date: "desc" },
    take: 200,
  });
}

export async function createSession(input: CounsellingCreateInput) {
  const created = await db.counsellingSession.create({
    data: {
      studentId: input.studentId,
      counsellorId: input.counsellorId ?? null,
      date: new Date(`${input.date}T00:00:00.000Z`),
      type: input.type as CounsellingType,
      severity: input.severity as CounsellingSeverity,
      topic: input.topic.trim(),
      observation: input.observation.trim(),
      recommendation: input.recommendation ?? null,
      followUpOn: input.followUpOn ? new Date(`${input.followUpOn}T00:00:00.000Z`) : null,
      isConfidential: input.isConfidential,
    },
  });
  await recordAudit({
    action: "counselling.create",
    entity: "CounsellingSession",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateSession(id: string, input: CounsellingCreateInput) {
  const before = await db.counsellingSession.findUnique({ where: { id } });
  if (!before) throw new Error("Session not found");
  const updated = await db.counsellingSession.update({
    where: { id },
    data: {
      counsellorId: input.counsellorId ?? null,
      date: new Date(`${input.date}T00:00:00.000Z`),
      type: input.type as CounsellingType,
      severity: input.severity as CounsellingSeverity,
      topic: input.topic.trim(),
      observation: input.observation.trim(),
      recommendation: input.recommendation ?? null,
      followUpOn: input.followUpOn ? new Date(`${input.followUpOn}T00:00:00.000Z`) : null,
      isConfidential: input.isConfidential,
    },
  });
  await recordAudit({
    action: "counselling.update",
    entity: "CounsellingSession",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteSession(id: string) {
  const before = await db.counsellingSession.findUnique({ where: { id } });
  if (!before) return;
  await db.counsellingSession.delete({ where: { id } });
  await recordAudit({
    action: "counselling.delete",
    entity: "CounsellingSession",
    entityId: id,
    before,
  });
}

export async function sessionsForStudent(studentId: string) {
  return db.counsellingSession.findMany({
    where: { studentId },
    include: { counsellor: { select: { firstName: true, lastName: true } } },
    orderBy: { date: "desc" },
  });
}

export async function counsellingStats() {
  const [total, followUp, high] = await Promise.all([
    db.counsellingSession.count(),
    db.counsellingSession.count({ where: { followUpOn: { gte: new Date() } } }),
    db.counsellingSession.count({ where: { severity: "HIGH" } }),
  ]);
  return { total, followUp, high };
}
