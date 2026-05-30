import { z } from "zod";
import type { InquiryPurpose, InquirySource, InquiryStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const inquiryStatuses = ["NEW", "CONTACTED", "FOLLOW_UP", "CONVERTED", "CLOSED"] as const;
export const inquirySources = [
  "WALK_IN", "PHONE", "EMAIL", "WEBSITE", "REFERRAL", "ADVERTISEMENT", "SOCIAL_MEDIA", "OTHER",
] as const;
export const inquiryPurposes = ["ADMISSION", "TRANSPORT", "GENERAL", "COMPLAINT", "EVENT", "OTHER"] as const;

export const inquiryCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().max(20).optional().nullable(),
  email: z.union([z.string().email(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  purpose: z.enum(inquiryPurposes).default("GENERAL"),
  classOfInterest: z.string().max(40).optional().nullable(),
  childName: z.string().max(120).optional().nullable(),
  source: z.enum(inquirySources).default("WALK_IN"),
  referredBy: z.string().max(120).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  status: z.enum(inquiryStatuses).default("NEW"),
  assignedTo: z.string().max(80).optional().nullable(),
  followUpAt: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
});

export type InquiryCreateInput = z.infer<typeof inquiryCreateSchema>;

export async function listInquiries(params: { q?: string; status?: InquiryStatus } = {}) {
  const where: Prisma.InquiryWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { phone: { contains: params.q, mode: "insensitive" } },
      { email: { contains: params.q, mode: "insensitive" } },
      { childName: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.inquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 300,
  });
}

export async function getInquiry(id: string) {
  return db.inquiry.findUnique({ where: { id } });
}

export async function createInquiry(input: InquiryCreateInput) {
  const created = await db.inquiry.create({
    data: {
      name: input.name.trim(),
      phone: input.phone ?? null,
      email: input.email ?? null,
      purpose: input.purpose as InquiryPurpose,
      classOfInterest: input.classOfInterest ?? null,
      childName: input.childName ?? null,
      source: input.source as InquirySource,
      referredBy: input.referredBy ?? null,
      notes: input.notes ?? null,
      status: input.status as InquiryStatus,
      assignedTo: input.assignedTo ?? null,
      followUpAt: input.followUpAt ?? null,
    },
  });
  await recordAudit({
    action: "inquiry.create",
    entity: "Inquiry",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateInquiry(id: string, input: InquiryCreateInput) {
  const before = await db.inquiry.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.inquiry.update({
    where: { id },
    data: {
      name: input.name.trim(),
      phone: input.phone ?? null,
      email: input.email ?? null,
      purpose: input.purpose as InquiryPurpose,
      classOfInterest: input.classOfInterest ?? null,
      childName: input.childName ?? null,
      source: input.source as InquirySource,
      referredBy: input.referredBy ?? null,
      notes: input.notes ?? null,
      status: input.status as InquiryStatus,
      assignedTo: input.assignedTo ?? null,
      followUpAt: input.followUpAt ?? null,
    },
  });
  await recordAudit({
    action: "inquiry.update",
    entity: "Inquiry",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function setInquiryStatus(id: string, status: InquiryStatus, closedReason?: string) {
  const before = await db.inquiry.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.inquiry.update({
    where: { id },
    data: {
      status,
      closedAt: status === "CLOSED" || status === "CONVERTED" ? new Date() : null,
      closedReason: closedReason ?? null,
    },
  });
  await recordAudit({
    action: `inquiry.${status.toLowerCase()}`,
    entity: "Inquiry",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteInquiry(id: string) {
  const before = await db.inquiry.findUnique({ where: { id } });
  if (!before) return;
  await db.inquiry.delete({ where: { id } });
  await recordAudit({
    action: "inquiry.delete",
    entity: "Inquiry",
    entityId: id,
    before,
  });
}

export async function inquiryStats() {
  const [total, newCount, contacted, followUp, converted, closed] = await Promise.all([
    db.inquiry.count(),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.inquiry.count({ where: { status: "CONTACTED" } }),
    db.inquiry.count({ where: { status: "FOLLOW_UP" } }),
    db.inquiry.count({ where: { status: "CONVERTED" } }),
    db.inquiry.count({ where: { status: "CLOSED" } }),
  ]);
  return { total, newCount, contacted, followUp, converted, closed };
}
