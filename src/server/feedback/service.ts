import { z } from "zod";
import type { FeedbackCategory, FeedbackStatus, FeedbackType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const feedbackTypes = ["COMPLAINT", "SUGGESTION", "COMPLIMENT", "QUERY"] as const;
export const feedbackCategories = [
  "ACADEMIC", "STAFF", "TRANSPORT", "INFRASTRUCTURE", "FEES", "SAFETY", "COMMUNICATION", "OTHER",
] as const;
export const feedbackStatuses = ["NEW", "UNDER_REVIEW", "RESOLVED", "CLOSED"] as const;

export const feedbackCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().max(20).optional().nullable(),
  email: z.union([z.string().email(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  relation: z.string().max(40).optional().nullable(),
  type: z.enum(feedbackTypes),
  category: z.enum(feedbackCategories).default("OTHER"),
  subject: z.string().min(2).max(200),
  message: z.string().min(2).max(4000),
  rating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  status: z.enum(feedbackStatuses).default("NEW"),
  isAnonymous: z.boolean().default(false),
});

export type FeedbackCreateInput = z.infer<typeof feedbackCreateSchema>;

export const feedbackRespondSchema = z.object({
  response: z.string().min(2).max(4000),
  respondedBy: z.string().max(80).optional().nullable(),
  status: z.enum(feedbackStatuses).default("RESOLVED"),
});

export type FeedbackRespondInput = z.infer<typeof feedbackRespondSchema>;

export async function listFeedback(params: {
  status?: FeedbackStatus;
  type?: FeedbackType;
  q?: string;
} = {}) {
  const where: Prisma.FeedbackWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.type) where.type = params.type;
  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { subject: { contains: params.q, mode: "insensitive" } },
      { message: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.feedback.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 300,
  });
}

export async function createFeedback(input: FeedbackCreateInput) {
  const created = await db.feedback.create({
    data: {
      name: input.isAnonymous ? "Anonymous" : input.name.trim(),
      phone: input.isAnonymous ? null : input.phone ?? null,
      email: input.isAnonymous ? null : input.email ?? null,
      relation: input.relation ?? null,
      type: input.type as FeedbackType,
      category: input.category as FeedbackCategory,
      subject: input.subject.trim(),
      message: input.message.trim(),
      rating: input.rating ?? null,
      status: input.status as FeedbackStatus,
      isAnonymous: input.isAnonymous,
    },
  });
  await recordAudit({
    action: "feedback.create",
    entity: "Feedback",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function respondFeedback(id: string, input: FeedbackRespondInput) {
  const before = await db.feedback.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.feedback.update({
    where: { id },
    data: {
      response: input.response,
      respondedAt: new Date(),
      respondedBy: input.respondedBy ?? null,
      status: input.status as FeedbackStatus,
    },
  });
  await recordAudit({
    action: "feedback.respond",
    entity: "Feedback",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function setFeedbackStatus(id: string, status: FeedbackStatus) {
  const before = await db.feedback.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.feedback.update({
    where: { id },
    data: { status },
  });
  await recordAudit({
    action: `feedback.${status.toLowerCase()}`,
    entity: "Feedback",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteFeedback(id: string) {
  const before = await db.feedback.findUnique({ where: { id } });
  if (!before) return;
  await db.feedback.delete({ where: { id } });
  await recordAudit({
    action: "feedback.delete",
    entity: "Feedback",
    entityId: id,
    before,
  });
}

export async function feedbackStats() {
  const [total, complaints, suggestions, compliments, queries, newCount, resolved] = await Promise.all([
    db.feedback.count(),
    db.feedback.count({ where: { type: "COMPLAINT" } }),
    db.feedback.count({ where: { type: "SUGGESTION" } }),
    db.feedback.count({ where: { type: "COMPLIMENT" } }),
    db.feedback.count({ where: { type: "QUERY" } }),
    db.feedback.count({ where: { status: "NEW" } }),
    db.feedback.count({ where: { status: "RESOLVED" } }),
  ]);
  // Average rating where provided
  const ratings = await db.feedback.findMany({
    where: { rating: { not: null } },
    select: { rating: true },
  });
  const avgRating = ratings.length > 0
    ? ratings.reduce((t, r) => t + (r.rating ?? 0), 0) / ratings.length
    : 0;
  return { total, complaints, suggestions, compliments, queries, newCount, resolved, avgRating };
}
