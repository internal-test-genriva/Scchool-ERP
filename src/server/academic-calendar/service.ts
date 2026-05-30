import { z } from "zod";
import type { AcademicEntryType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const academicEntryTypes = [
  "TERM_START", "TERM_END", "VACATION", "EXAM_WEEK", "ADMISSION_WINDOW", "RESULT_DAY", "ORIENTATION", "GENERAL",
] as const;

export const academicCalendarSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(academicEntryTypes).default("GENERAL"),
  startDate: z.string().min(1),
  endDate: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  academicYearId: z.string().optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  colorHex: z.string().max(20).optional().nullable(),
  isPublished: z.boolean().default(true),
});
export type AcademicCalendarInput = z.infer<typeof academicCalendarSchema>;

function toDate(s: string) { return new Date(`${s}T00:00:00.000Z`); }

export async function listAcademicEntries(params: {
  academicYearId?: string; type?: AcademicEntryType; from?: string; to?: string;
} = {}) {
  const where: Prisma.AcademicCalendarEntryWhereInput = {};
  if (params.academicYearId) where.academicYearId = params.academicYearId;
  if (params.type) where.type = params.type;
  if (params.from || params.to) {
    where.startDate = {};
    if (params.from) (where.startDate as Prisma.DateTimeFilter).gte = toDate(params.from);
    if (params.to) (where.startDate as Prisma.DateTimeFilter).lte = toDate(params.to);
  }
  return db.academicCalendarEntry.findMany({ where, orderBy: { startDate: "asc" }, take: 365 });
}

export async function createAcademicEntry(input: AcademicCalendarInput) {
  const created = await db.academicCalendarEntry.create({
    data: {
      title: input.title.trim(),
      type: input.type,
      startDate: toDate(input.startDate),
      endDate: input.endDate ? toDate(input.endDate) : null,
      academicYearId: input.academicYearId || null,
      description: input.description || null,
      colorHex: input.colorHex || null,
      isPublished: input.isPublished,
    },
  });
  await recordAudit({ action: "academic-calendar.create", entity: "AcademicCalendarEntry", entityId: created.id, after: created });
  return created;
}

export async function updateAcademicEntry(id: string, input: AcademicCalendarInput) {
  const before = await db.academicCalendarEntry.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.academicCalendarEntry.update({
    where: { id },
    data: {
      title: input.title.trim(),
      type: input.type,
      startDate: toDate(input.startDate),
      endDate: input.endDate ? toDate(input.endDate) : null,
      academicYearId: input.academicYearId || null,
      description: input.description || null,
      colorHex: input.colorHex || null,
      isPublished: input.isPublished,
    },
  });
  await recordAudit({ action: "academic-calendar.update", entity: "AcademicCalendarEntry", entityId: id, before, after: updated });
  return updated;
}

export async function deleteAcademicEntry(id: string) {
  const before = await db.academicCalendarEntry.findUnique({ where: { id } });
  if (!before) return;
  await db.academicCalendarEntry.delete({ where: { id } });
  await recordAudit({ action: "academic-calendar.delete", entity: "AcademicCalendarEntry", entityId: id, before });
}
