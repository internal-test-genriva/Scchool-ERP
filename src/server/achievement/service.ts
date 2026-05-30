import { z } from "zod";
import type { AchievementCategory, AchievementLevel, AchievementPosition, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const achievementCategories = [
  "ACADEMIC", "SPORTS", "ARTS", "CULTURAL", "LEADERSHIP", "SCIENCE", "OLYMPIAD", "OTHER",
] as const;
export const achievementLevels = [
  "SCHOOL", "INTER_SCHOOL", "DISTRICT", "STATE", "NATIONAL", "INTERNATIONAL",
] as const;
export const achievementPositions = [
  "WINNER", "RUNNER_UP", "SECOND_RUNNER_UP", "PARTICIPANT", "HONORABLE_MENTION", "GOLD", "SILVER", "BRONZE",
] as const;

export const achievementSchema = z.object({
  studentId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  category: z.enum(achievementCategories).default("ACADEMIC"),
  level: z.enum(achievementLevels).default("SCHOOL"),
  position: z.enum(achievementPositions).optional().nullable(),
  date: z.string().min(1),
  awardedBy: z.string().max(160).optional().nullable(),
  certificateUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  points: z.coerce.number().int().min(0).max(10_000).default(0),
  recordedById: z.string().optional().nullable(),
});

export type AchievementInput = z.infer<typeof achievementSchema>;

export async function listAchievements(params: {
  studentId?: string;
  category?: AchievementCategory;
  level?: AchievementLevel;
  q?: string;
} = {}) {
  const where: Prisma.AchievementWhereInput = {};
  if (params.studentId) where.studentId = params.studentId;
  if (params.category) where.category = params.category;
  if (params.level) where.level = params.level;
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { awardedBy: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.achievement.findMany({
    where,
    orderBy: { date: "desc" },
    take: 300,
  });
}

export async function createAchievement(input: AchievementInput) {
  const created = await db.achievement.create({
    data: {
      studentId: input.studentId,
      title: input.title.trim(),
      description: input.description ?? null,
      category: input.category as AchievementCategory,
      level: input.level as AchievementLevel,
      position: (input.position as AchievementPosition | undefined) ?? null,
      date: new Date(`${input.date}T00:00:00.000Z`),
      awardedBy: input.awardedBy ?? null,
      certificateUrl: input.certificateUrl ?? null,
      points: input.points,
      recordedById: input.recordedById ?? null,
    },
  });
  await recordAudit({
    action: "achievement.create",
    entity: "Achievement",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateAchievement(id: string, input: AchievementInput) {
  const before = await db.achievement.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.achievement.update({
    where: { id },
    data: {
      studentId: input.studentId,
      title: input.title.trim(),
      description: input.description ?? null,
      category: input.category as AchievementCategory,
      level: input.level as AchievementLevel,
      position: (input.position as AchievementPosition | undefined) ?? null,
      date: new Date(`${input.date}T00:00:00.000Z`),
      awardedBy: input.awardedBy ?? null,
      certificateUrl: input.certificateUrl ?? null,
      points: input.points,
    },
  });
  await recordAudit({
    action: "achievement.update",
    entity: "Achievement",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteAchievement(id: string) {
  const before = await db.achievement.findUnique({ where: { id } });
  if (!before) return;
  await db.achievement.delete({ where: { id } });
  await recordAudit({
    action: "achievement.delete",
    entity: "Achievement",
    entityId: id,
    before,
  });
}

export async function achievementStats() {
  const [total, school, district, state, national, intl] = await Promise.all([
    db.achievement.count(),
    db.achievement.count({ where: { level: "SCHOOL" } }),
    db.achievement.count({ where: { level: "DISTRICT" } }),
    db.achievement.count({ where: { level: "STATE" } }),
    db.achievement.count({ where: { level: "NATIONAL" } }),
    db.achievement.count({ where: { level: "INTERNATIONAL" } }),
  ]);
  return { total, school, district, state, national, international: intl };
}
