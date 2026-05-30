import { z } from "zod";
import type { EventAudience, EventCategory, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const eventCategories = [
  "ACADEMIC", "CULTURAL", "SPORTS", "PARENT_MEETING", "ASSEMBLY",
  "EXAM", "HOLIDAY", "CELEBRATION", "TRIP", "OTHER",
] as const;

export const eventAudiences = ["ALL", "STUDENTS", "STAFF", "PARENTS", "ADMIN_ONLY"] as const;

export const eventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.enum(eventCategories).default("OTHER"),
  audience: z.enum(eventAudiences).default("ALL"),
  startDate: z.string().min(1),
  endDate: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  colorHex: z.string().max(20).optional().nullable(),
  coverUrl: z.string().url().optional().or(z.literal("")).nullable(),
  organizer: z.string().max(120).optional().nullable(),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  isPublic: z.boolean().default(true),
  cancelled: z.boolean().default(false),
});
export type EventInput = z.infer<typeof eventSchema>;

function toDate(s: string) { return new Date(`${s}T00:00:00.000Z`); }

export async function listEvents(params: {
  category?: EventCategory; audience?: EventAudience;
  from?: string; to?: string; q?: string;
} = {}) {
  const where: Prisma.EventWhereInput = {};
  if (params.category) where.category = params.category;
  if (params.audience) where.audience = params.audience;
  if (params.q) where.title = { contains: params.q, mode: "insensitive" };
  if (params.from || params.to) {
    where.startDate = {};
    if (params.from) (where.startDate as Prisma.DateTimeFilter).gte = toDate(params.from);
    if (params.to) (where.startDate as Prisma.DateTimeFilter).lte = toDate(params.to);
  }
  return db.event.findMany({ where, orderBy: { startDate: "desc" }, take: 300 });
}

export async function createEvent(input: EventInput) {
  const created = await db.event.create({
    data: {
      title: input.title.trim(),
      category: input.category,
      audience: input.audience,
      startDate: toDate(input.startDate),
      endDate: input.endDate ? toDate(input.endDate) : null,
      startTime: input.startTime || null,
      endTime: input.endTime || null,
      location: input.location || null,
      description: input.description || null,
      colorHex: input.colorHex || null,
      coverUrl: input.coverUrl || null,
      organizer: input.organizer || null,
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      isPublic: input.isPublic,
      cancelled: input.cancelled,
    },
  });
  await recordAudit({ action: "event.create", entity: "Event", entityId: created.id, after: created });
  return created;
}

export async function updateEvent(id: string, input: EventInput) {
  const before = await db.event.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.event.update({
    where: { id },
    data: {
      title: input.title.trim(),
      category: input.category,
      audience: input.audience,
      startDate: toDate(input.startDate),
      endDate: input.endDate ? toDate(input.endDate) : null,
      startTime: input.startTime || null,
      endTime: input.endTime || null,
      location: input.location || null,
      description: input.description || null,
      colorHex: input.colorHex || null,
      coverUrl: input.coverUrl || null,
      organizer: input.organizer || null,
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      isPublic: input.isPublic,
      cancelled: input.cancelled,
    },
  });
  await recordAudit({ action: "event.update", entity: "Event", entityId: id, before, after: updated });
  return updated;
}

export async function deleteEvent(id: string) {
  const before = await db.event.findUnique({ where: { id } });
  if (!before) return;
  await db.event.delete({ where: { id } });
  await recordAudit({ action: "event.delete", entity: "Event", entityId: id, before });
}

export async function eventStats() {
  const now = new Date();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const [total, upcoming, thisMonth, cancelled] = await Promise.all([
    db.event.count(),
    db.event.count({ where: { startDate: { gte: now }, cancelled: false } }),
    db.event.count({ where: { startDate: { gte: now, lte: monthEnd }, cancelled: false } }),
    db.event.count({ where: { cancelled: true } }),
  ]);
  return { total, upcoming, thisMonth, cancelled };
}
