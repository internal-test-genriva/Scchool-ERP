import { z } from "zod";
import type { PerformanceRating, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const performanceRatings = [
  "EXCEEDS",
  "MEETS",
  "PARTIALLY_MEETS",
  "NEEDS_IMPROVEMENT",
] as const;

export const reviewSchema = z.object({
  staffId: z.string().min(1),
  reviewerId: z
    .union([z.string().min(1), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  period: z.string().trim().min(2, "Period required").max(40),
  rating: z.enum(performanceRatings),
  strengths: z.string().trim().max(2000).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  improvements: z.string().trim().max(2000).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  notes: z.string().trim().max(2000).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

export async function listReviews(params: {
  staffId?: string;
  period?: string;
  rating?: PerformanceRating;
}) {
  const where: Prisma.PerformanceReviewWhereInput = {};
  if (params.staffId) where.staffId = params.staffId;
  if (params.period) where.period = params.period;
  if (params.rating) where.rating = params.rating;

  return db.performanceReview.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      staff: { select: { id: true, firstName: true, lastName: true, employeeNo: true, designation: true, photoUrl: true } },
      reviewer: { select: { id: true, firstName: true, lastName: true } },
    },
  });
}

export async function listPeriods() {
  const rows = await db.performanceReview.findMany({
    distinct: ["period"],
    select: { period: true },
    orderBy: { period: "desc" },
  });
  return rows.map((r) => r.period);
}

export async function createReview(input: ReviewInput) {
  const created = await db.performanceReview.create({
    data: {
      staffId: input.staffId,
      reviewerId: input.reviewerId ?? null,
      period: input.period,
      rating: input.rating,
      strengths: input.strengths ?? null,
      improvements: input.improvements ?? null,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "performance.create",
    entity: "PerformanceReview",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteReview(id: string) {
  const before = await db.performanceReview.findUnique({ where: { id } });
  if (!before) throw new Error("Review not found");
  await db.performanceReview.delete({ where: { id } });
  await recordAudit({
    action: "performance.delete",
    entity: "PerformanceReview",
    entityId: id,
    before,
  });
}

/** Aggregate counts per rating for the chart on the overview page. */
export async function ratingBreakdown(period?: string) {
  const where: Prisma.PerformanceReviewWhereInput = period ? { period } : {};
  const grouped = await db.performanceReview.groupBy({
    by: ["rating"],
    where,
    _count: { _all: true },
  });
  const out: Record<PerformanceRating, number> = {
    EXCEEDS: 0,
    MEETS: 0,
    PARTIALLY_MEETS: 0,
    NEEDS_IMPROVEMENT: 0,
  };
  for (const g of grouped) {
    out[g.rating] = g._count._all;
  }
  return out;
}
