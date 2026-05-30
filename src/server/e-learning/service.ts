import { z } from "zod";
import type { ELearningLessonKind, ELearningStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const courseStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const lessonKinds = ["VIDEO", "ARTICLE", "PDF", "QUIZ", "ASSIGNMENT"] as const;
export const courseLevels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;

export const courseSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().max(4000).optional().nullable(),
  subjectId: z.string().optional().nullable(),
  classId: z.string().optional().nullable(),
  instructorId: z.string().optional().nullable(),
  thumbnailUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  level: z.enum(courseLevels).optional().nullable(),
  status: z.enum(courseStatuses).default("DRAFT"),
});

export type CourseInput = z.infer<typeof courseSchema>;

export const lessonSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  kind: z.enum(lessonKinds).default("VIDEO"),
  videoUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  contentMd: z.string().max(20_000).optional().nullable(),
  attachmentUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  durationSec: z.coerce.number().int().min(0).default(0),
  sortOrder: z.coerce.number().int().min(0).default(100),
  isPreview: z.boolean().default(false),
});

export type LessonInput = z.infer<typeof lessonSchema>;

// ─── Courses ─────────────────────────────────────────────────────────────

export async function listCourses(params: { q?: string; status?: ELearningStatus } = {}) {
  const where: Prisma.ELearningCourseWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.q) where.title = { contains: params.q, mode: "insensitive" };
  return db.eLearningCourse.findMany({
    where,
    include: { _count: { select: { lessons: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function getCourse(id: string) {
  return db.eLearningCourse.findUnique({
    where: { id },
    include: { lessons: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function createCourse(input: CourseInput) {
  const created = await db.eLearningCourse.create({
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      subjectId: input.subjectId ?? null,
      classId: input.classId ?? null,
      instructorId: input.instructorId ?? null,
      thumbnailUrl: input.thumbnailUrl ?? null,
      level: input.level ?? null,
      status: input.status as ELearningStatus,
    },
  });
  await recordAudit({
    action: "course.create",
    entity: "ELearningCourse",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateCourse(id: string, input: CourseInput) {
  const before = await db.eLearningCourse.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.eLearningCourse.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      subjectId: input.subjectId ?? null,
      classId: input.classId ?? null,
      instructorId: input.instructorId ?? null,
      thumbnailUrl: input.thumbnailUrl ?? null,
      level: input.level ?? null,
      status: input.status as ELearningStatus,
    },
  });
  await recordAudit({
    action: "course.update",
    entity: "ELearningCourse",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteCourse(id: string) {
  const before = await db.eLearningCourse.findUnique({ where: { id } });
  if (!before) return;
  await db.eLearningCourse.delete({ where: { id } });
  await recordAudit({
    action: "course.delete",
    entity: "ELearningCourse",
    entityId: id,
    before,
  });
}

// ─── Lessons ─────────────────────────────────────────────────────────────

export async function addLesson(input: LessonInput) {
  const created = await db.eLearningLesson.create({
    data: {
      courseId: input.courseId,
      title: input.title.trim(),
      kind: input.kind as ELearningLessonKind,
      videoUrl: input.videoUrl ?? null,
      contentMd: input.contentMd ?? null,
      attachmentUrl: input.attachmentUrl ?? null,
      durationSec: input.durationSec,
      sortOrder: input.sortOrder,
      isPreview: input.isPreview,
    },
  });
  // recompute course total duration
  const total = await db.eLearningLesson.aggregate({
    where: { courseId: input.courseId },
    _sum: { durationSec: true },
  });
  await db.eLearningCourse.update({
    where: { id: input.courseId },
    data: { durationMin: Math.round((total._sum.durationSec ?? 0) / 60) },
  });
  await recordAudit({
    action: "course.lesson.add",
    entity: "ELearningLesson",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteLesson(id: string) {
  const before = await db.eLearningLesson.findUnique({ where: { id } });
  if (!before) return;
  await db.eLearningLesson.delete({ where: { id } });
  const total = await db.eLearningLesson.aggregate({
    where: { courseId: before.courseId },
    _sum: { durationSec: true },
  });
  await db.eLearningCourse.update({
    where: { id: before.courseId },
    data: { durationMin: Math.round((total._sum.durationSec ?? 0) / 60) },
  });
  await recordAudit({
    action: "course.lesson.delete",
    entity: "ELearningLesson",
    entityId: id,
    before,
  });
}

export async function courseStats() {
  const [total, published, drafts, archived] = await Promise.all([
    db.eLearningCourse.count(),
    db.eLearningCourse.count({ where: { status: "PUBLISHED" } }),
    db.eLearningCourse.count({ where: { status: "DRAFT" } }),
    db.eLearningCourse.count({ where: { status: "ARCHIVED" } }),
  ]);
  const totalLessons = await db.eLearningLesson.count();
  return { total, published, drafts, archived, totalLessons };
}
