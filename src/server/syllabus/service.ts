import { z } from "zod";
import type { Prisma, SyllabusStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const syllabusStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export const syllabusSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional().nullable(),
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  academicYearId: z.string().optional().nullable(),
  attachmentUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  status: z.enum(syllabusStatuses).default("PUBLISHED"),
});

export type SyllabusInput = z.infer<typeof syllabusSchema>;

export const chapterSchema = z.object({
  syllabusId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(100),
  estHours: z.coerce.number().int().min(0).max(500).default(0),
  topics: z.string().max(4000).optional().nullable(),
  isCompleted: z.boolean().default(false),
});

export type ChapterInput = z.infer<typeof chapterSchema>;

export async function listSyllabi(params: {
  classId?: string;
  subjectId?: string;
  status?: SyllabusStatus;
} = {}) {
  const where: Prisma.SyllabusWhereInput = {};
  if (params.classId) where.classId = params.classId;
  if (params.subjectId) where.subjectId = params.subjectId;
  if (params.status) where.status = params.status;
  return db.syllabus.findMany({
    where,
    include: { _count: { select: { chapters: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function getSyllabus(id: string) {
  return db.syllabus.findUnique({
    where: { id },
    include: { chapters: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function createSyllabus(input: SyllabusInput) {
  const created = await db.syllabus.create({
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      classId: input.classId,
      subjectId: input.subjectId,
      academicYearId: input.academicYearId ?? null,
      attachmentUrl: input.attachmentUrl ?? null,
      status: input.status as SyllabusStatus,
    },
  });
  await recordAudit({
    action: "syllabus.create",
    entity: "Syllabus",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateSyllabus(id: string, input: SyllabusInput) {
  const before = await db.syllabus.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.syllabus.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      classId: input.classId,
      subjectId: input.subjectId,
      academicYearId: input.academicYearId ?? null,
      attachmentUrl: input.attachmentUrl ?? null,
      status: input.status as SyllabusStatus,
    },
  });
  await recordAudit({
    action: "syllabus.update",
    entity: "Syllabus",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteSyllabus(id: string) {
  const before = await db.syllabus.findUnique({ where: { id } });
  if (!before) return;
  await db.syllabus.delete({ where: { id } });
  await recordAudit({
    action: "syllabus.delete",
    entity: "Syllabus",
    entityId: id,
    before,
  });
}

// ─── Chapters ───────────────────────────────────────────────────────────

export async function addChapter(input: ChapterInput) {
  const created = await db.syllabusChapter.create({
    data: {
      syllabusId: input.syllabusId,
      title: input.title.trim(),
      description: input.description ?? null,
      sortOrder: input.sortOrder,
      estHours: input.estHours,
      topics: input.topics ?? null,
      isCompleted: input.isCompleted,
      completedAt: input.isCompleted ? new Date() : null,
    },
  });
  await recordAudit({
    action: "syllabus.chapter.add",
    entity: "SyllabusChapter",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateChapter(id: string, input: ChapterInput) {
  const before = await db.syllabusChapter.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.syllabusChapter.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      sortOrder: input.sortOrder,
      estHours: input.estHours,
      topics: input.topics ?? null,
      isCompleted: input.isCompleted,
      completedAt: input.isCompleted && !before.isCompleted ? new Date() : input.isCompleted ? before.completedAt : null,
    },
  });
  await recordAudit({
    action: "syllabus.chapter.update",
    entity: "SyllabusChapter",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function toggleChapterCompleted(id: string) {
  const before = await db.syllabusChapter.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const next = !before.isCompleted;
  const updated = await db.syllabusChapter.update({
    where: { id },
    data: {
      isCompleted: next,
      completedAt: next ? new Date() : null,
    },
  });
  await recordAudit({
    action: `syllabus.chapter.${next ? "complete" : "reopen"}`,
    entity: "SyllabusChapter",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteChapter(id: string) {
  const before = await db.syllabusChapter.findUnique({ where: { id } });
  if (!before) return;
  await db.syllabusChapter.delete({ where: { id } });
  await recordAudit({
    action: "syllabus.chapter.delete",
    entity: "SyllabusChapter",
    entityId: id,
    before,
  });
}

export async function syllabusStats() {
  const [total, published, drafts] = await Promise.all([
    db.syllabus.count(),
    db.syllabus.count({ where: { status: "PUBLISHED" } }),
    db.syllabus.count({ where: { status: "DRAFT" } }),
  ]);
  const totalChapters = await db.syllabusChapter.count();
  const completedChapters = await db.syllabusChapter.count({ where: { isCompleted: true } });
  return {
    total,
    published,
    drafts,
    totalChapters,
    completedChapters,
    completionPct: totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0,
  };
}
