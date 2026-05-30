import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const holidayTypes = ["GAZETTED", "RESTRICTED", "LOCAL", "SCHOOL", "OTHER"] as const;

export const holidaySchema = z.object({
  name: z.string().trim().min(1).max(120),
  date: z.string().min(1),
  type: z.enum(holidayTypes).default("GAZETTED"),
  description: z.string().max(500).optional().nullable(),
});
export type HolidayInput = z.infer<typeof holidaySchema>;

export async function listHolidays(params: { from?: string; to?: string; q?: string; type?: string } = {}) {
  const where: Prisma.HolidayWhereInput = {};
  if (params.q) where.name = { contains: params.q, mode: "insensitive" };
  if (params.type) where.type = params.type;
  if (params.from || params.to) {
    where.date = {};
    if (params.from) (where.date as Prisma.DateTimeFilter).gte = new Date(`${params.from}T00:00:00.000Z`);
    if (params.to) (where.date as Prisma.DateTimeFilter).lte = new Date(`${params.to}T00:00:00.000Z`);
  }
  return db.holiday.findMany({ where, orderBy: { date: "asc" }, take: 365 });
}

export async function createHoliday(input: HolidayInput) {
  const created = await db.holiday.create({
    data: {
      name: input.name.trim(),
      date: new Date(`${input.date}T00:00:00.000Z`),
      type: input.type,
      description: input.description || null,
    },
  });
  await recordAudit({ action: "holiday.create", entity: "Holiday", entityId: created.id, after: created });
  return created;
}

export async function updateHoliday(id: string, input: HolidayInput) {
  const before = await db.holiday.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.holiday.update({
    where: { id },
    data: {
      name: input.name.trim(),
      date: new Date(`${input.date}T00:00:00.000Z`),
      type: input.type,
      description: input.description || null,
    },
  });
  await recordAudit({ action: "holiday.update", entity: "Holiday", entityId: id, before, after: updated });
  return updated;
}

export async function deleteHoliday(id: string) {
  const before = await db.holiday.findUnique({ where: { id } });
  if (!before) return;
  await db.holiday.delete({ where: { id } });
  await recordAudit({ action: "holiday.delete", entity: "Holiday", entityId: id, before });
}

export async function holidayStats() {
  const now = new Date();
  const yearEnd = new Date(now.getFullYear(), 11, 31);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const [total, thisYear, thisMonth, upcoming] = await Promise.all([
    db.holiday.count(),
    db.holiday.count({ where: { date: { gte: new Date(now.getFullYear(), 0, 1), lte: yearEnd } } }),
    db.holiday.count({ where: { date: { gte: now, lte: monthEnd } } }),
    db.holiday.count({ where: { date: { gte: now } } }),
  ]);
  return { total, thisYear, thisMonth, upcoming };
}
