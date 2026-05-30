import { z } from "zod";
import type { LiveClassPlatform, LiveClassRecurrence, LiveClassStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const liveClassPlatforms = ["ZOOM", "GOOGLE_MEET", "JITSI", "MS_TEAMS", "CUSTOM"] as const;
export const liveClassRecurrences = ["NONE", "DAILY", "WEEKLY"] as const;
export const liveClassStatuses = ["SCHEDULED", "LIVE", "ENDED", "CANCELLED"] as const;

export const liveClassSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional().nullable(),
  sectionId: z.string().min(1),
  subjectId: z.string().optional().nullable(),
  hostId: z.string().optional().nullable(),
  scheduledAt: z.string().min(1), // YYYY-MM-DDTHH:MM
  durationMinutes: z.coerce.number().int().min(5).max(600).default(45),
  platform: z.enum(liveClassPlatforms).default("GOOGLE_MEET"),
  meetingUrl: z.string().url(),
  meetingId: z.string().max(80).optional().nullable(),
  passcode: z.string().max(40).optional().nullable(),
  recurrence: z.enum(liveClassRecurrences).default("NONE"),
  recordingUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  status: z.enum(liveClassStatuses).default("SCHEDULED"),
  notes: z.string().max(2000).optional().nullable(),
});

export type LiveClassInput = z.infer<typeof liveClassSchema>;

export async function listLiveClasses(params: {
  sectionId?: string;
  status?: LiveClassStatus;
  from?: Date;
  to?: Date;
} = {}) {
  const where: Prisma.LiveClassWhereInput = {};
  if (params.sectionId) where.sectionId = params.sectionId;
  if (params.status) where.status = params.status;
  if (params.from && params.to) where.scheduledAt = { gte: params.from, lte: params.to };
  return db.liveClass.findMany({
    where,
    orderBy: { scheduledAt: "desc" },
    take: 200,
  });
}

export async function getLiveClass(id: string) {
  return db.liveClass.findUnique({ where: { id } });
}

export async function createLiveClass(input: LiveClassInput) {
  const created = await db.liveClass.create({
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      sectionId: input.sectionId,
      subjectId: input.subjectId ?? null,
      hostId: input.hostId ?? null,
      scheduledAt: new Date(input.scheduledAt),
      durationMinutes: input.durationMinutes,
      platform: input.platform as LiveClassPlatform,
      meetingUrl: input.meetingUrl,
      meetingId: input.meetingId ?? null,
      passcode: input.passcode ?? null,
      recurrence: input.recurrence as LiveClassRecurrence,
      recordingUrl: input.recordingUrl ?? null,
      status: input.status as LiveClassStatus,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "live_class.create",
    entity: "LiveClass",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateLiveClass(id: string, input: LiveClassInput) {
  const before = await db.liveClass.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.liveClass.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      sectionId: input.sectionId,
      subjectId: input.subjectId ?? null,
      hostId: input.hostId ?? null,
      scheduledAt: new Date(input.scheduledAt),
      durationMinutes: input.durationMinutes,
      platform: input.platform as LiveClassPlatform,
      meetingUrl: input.meetingUrl,
      meetingId: input.meetingId ?? null,
      passcode: input.passcode ?? null,
      recurrence: input.recurrence as LiveClassRecurrence,
      recordingUrl: input.recordingUrl ?? null,
      status: input.status as LiveClassStatus,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "live_class.update",
    entity: "LiveClass",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function setStatus(id: string, status: LiveClassStatus) {
  const before = await db.liveClass.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.liveClass.update({
    where: { id },
    data: { status },
  });
  await recordAudit({
    action: `live_class.${status.toLowerCase()}`,
    entity: "LiveClass",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteLiveClass(id: string) {
  const before = await db.liveClass.findUnique({ where: { id } });
  if (!before) return;
  await db.liveClass.delete({ where: { id } });
  await recordAudit({
    action: "live_class.delete",
    entity: "LiveClass",
    entityId: id,
    before,
  });
}

export async function liveClassStats() {
  const now = new Date();
  const todayEnd = new Date(now.getTime() + 86400_000);
  const [total, scheduled, live, ended] = await Promise.all([
    db.liveClass.count(),
    db.liveClass.count({ where: { status: "SCHEDULED" } }),
    db.liveClass.count({ where: { status: "LIVE" } }),
    db.liveClass.count({ where: { status: "ENDED" } }),
  ]);
  const upcomingToday = await db.liveClass.count({
    where: {
      status: { in: ["SCHEDULED", "LIVE"] },
      scheduledAt: { gte: now, lte: todayEnd },
    },
  });
  return { total, scheduled, live, ended, upcomingToday };
}
