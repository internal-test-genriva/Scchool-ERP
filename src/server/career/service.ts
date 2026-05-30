import { z } from "zod";
import type { CareerEventType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const CAREER_TYPES = [
  "JOIN",
  "PROMOTION",
  "INCREMENT",
  "TRANSFER",
  "ROLE_CHANGE",
  "SEPARATION",
  "OTHER",
] as const;

export const careerEventSchema = z.object({
  staffId: z.string().min(1),
  type: z.enum(CAREER_TYPES),
  effectiveDate: z.coerce.date(),
  fromValue: z.string().trim().max(200).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  toValue:   z.string().trim().max(200).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  notes:     z.string().trim().max(500).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type CareerEventInput = z.infer<typeof careerEventSchema>;

export async function listCareerEventsForStaff(staffId: string) {
  return db.careerEvent.findMany({
    where: { staffId },
    orderBy: { effectiveDate: "desc" },
  });
}

export async function listCareerEvents(params: { type?: CareerEventType; staffId?: string; q?: string }) {
  const where: Prisma.CareerEventWhereInput = {};
  if (params.type) where.type = params.type;
  if (params.staffId) where.staffId = params.staffId;
  if (params.q) {
    where.OR = [
      { staff: { firstName: { contains: params.q, mode: "insensitive" } } },
      { staff: { lastName:  { contains: params.q, mode: "insensitive" } } },
      { staff: { employeeNo: { contains: params.q, mode: "insensitive" } } },
      { notes: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.careerEvent.findMany({
    where,
    orderBy: { effectiveDate: "desc" },
    include: {
      staff: {
        select: {
          id: true, firstName: true, lastName: true,
          employeeNo: true, photoUrl: true, designation: true,
        },
      },
    },
  });
}

export async function createCareerEvent(input: CareerEventInput) {
  const created = await db.careerEvent.create({ data: input });
  await recordAudit({
    action: "career_event.create",
    entity: "CareerEvent",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteCareerEvent(id: string) {
  const before = await db.careerEvent.findUnique({ where: { id } });
  if (!before) throw new Error("Career event not found");
  await db.careerEvent.delete({ where: { id } });
  await recordAudit({
    action: "career_event.delete",
    entity: "CareerEvent",
    entityId: id,
    before,
  });
}
