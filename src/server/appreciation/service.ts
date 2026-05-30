import { z } from "zod";
import type { AppreciationCategory, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const appreciationCategories = [
  "BEHAVIOR", "HELPFULNESS", "IMPROVEMENT", "CREATIVITY", "LEADERSHIP", "PUNCTUALITY", "ACADEMIC", "OTHER",
] as const;

export const appreciationSchema = z.object({
  studentId: z.string().min(1),
  givenById: z.string().optional().nullable(),
  title: z.string().trim().min(1).max(200),
  message: z.string().min(2).max(2000),
  category: z.enum(appreciationCategories).default("BEHAVIOR"),
  date: z.string().min(1),
  isPublished: z.boolean().default(true),
});

export type AppreciationInput = z.infer<typeof appreciationSchema>;

export async function listAppreciations(params: {
  studentId?: string;
  category?: AppreciationCategory;
  q?: string;
} = {}) {
  const where: Prisma.AppreciationWhereInput = {};
  if (params.studentId) where.studentId = params.studentId;
  if (params.category) where.category = params.category;
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { message: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.appreciation.findMany({
    where,
    orderBy: { date: "desc" },
    take: 300,
  });
}

export async function createAppreciation(input: AppreciationInput) {
  const created = await db.appreciation.create({
    data: {
      studentId: input.studentId,
      givenById: input.givenById ?? null,
      title: input.title.trim(),
      message: input.message.trim(),
      category: input.category as AppreciationCategory,
      date: new Date(`${input.date}T00:00:00.000Z`),
      isPublished: input.isPublished,
    },
  });
  await recordAudit({
    action: "appreciation.create",
    entity: "Appreciation",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateAppreciation(id: string, input: AppreciationInput) {
  const before = await db.appreciation.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.appreciation.update({
    where: { id },
    data: {
      studentId: input.studentId,
      title: input.title.trim(),
      message: input.message.trim(),
      category: input.category as AppreciationCategory,
      date: new Date(`${input.date}T00:00:00.000Z`),
      isPublished: input.isPublished,
    },
  });
  await recordAudit({
    action: "appreciation.update",
    entity: "Appreciation",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteAppreciation(id: string) {
  const before = await db.appreciation.findUnique({ where: { id } });
  if (!before) return;
  await db.appreciation.delete({ where: { id } });
  await recordAudit({
    action: "appreciation.delete",
    entity: "Appreciation",
    entityId: id,
    before,
  });
}

export async function appreciationStats() {
  const [total, published, thisMonth] = await Promise.all([
    db.appreciation.count(),
    db.appreciation.count({ where: { isPublished: true } }),
    db.appreciation.count({
      where: { date: { gte: new Date(new Date().setDate(1)) } },
    }),
  ]);
  return { total, published, thisMonth };
}
