import { z } from "zod";
import type { DutyStatus, DutyType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const DUTY_TYPES = ["EXAM_INVIGILATION", "EVENT", "SUBSTITUTION", "OTHER"] as const;
export const DUTY_STATUSES = ["PLANNED", "COMPLETED", "CANCELLED"] as const;

export const dutySchema = z
  .object({
    title: z.string().trim().min(2, "Title is required").max(120),
    type: z.enum(DUTY_TYPES),
    date: z.coerce.date(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")).transform((v) => (v ? v : null)),
    endTime:   z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")).transform((v) => (v ? v : null)),
    location:  z.string().trim().max(200).optional().or(z.literal("")).transform((v) => (v ? v : null)),
    notes:     z.string().trim().max(500).optional().or(z.literal("")).transform((v) => (v ? v : null)),
    staffIds:  z.array(z.string()).min(1, "Pick at least one staff member"),
  });

export type DutyInput = z.infer<typeof dutySchema>;

function dayOnly(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function timeToMinutes(t: string | null) {
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function timeRangesOverlap(
  aStart: string | null, aEnd: string | null,
  bStart: string | null, bEnd: string | null,
) {
  // If either side has no times, treat it as all-day → conflict
  if (!aStart || !aEnd || !bStart || !bEnd) return true;
  const aS = timeToMinutes(aStart)!, aE = timeToMinutes(aEnd)!;
  const bS = timeToMinutes(bStart)!, bE = timeToMinutes(bEnd)!;
  return aS < bE && bS < aE;
}

/** Returns existing duties for those staff on that date that overlap. */
export async function detectConflicts(
  staffIds: string[],
  date: Date,
  startTime: string | null,
  endTime: string | null,
  excludeDutyId?: string,
) {
  const day = dayOnly(date);
  const rows = await db.dutyAssignment.findMany({
    where: {
      staffId: { in: staffIds },
      duty: {
        date: day,
        status: { not: "CANCELLED" },
        ...(excludeDutyId ? { id: { not: excludeDutyId } } : {}),
      },
    },
    include: {
      duty: true,
      staff: { select: { id: true, firstName: true, lastName: true, employeeNo: true } },
    },
  });
  return rows.filter((r) => timeRangesOverlap(startTime, endTime, r.duty.startTime, r.duty.endTime));
}

export async function listDuties(params: { status?: DutyStatus; type?: DutyType; date?: Date; q?: string }) {
  const where: Prisma.DutyWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.type) where.type = params.type;
  if (params.date) where.date = dayOnly(params.date);
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { location: { contains: params.q, mode: "insensitive" } },
      { notes: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.duty.findMany({
    where,
    orderBy: [{ status: "asc" }, { date: "asc" }],
    include: {
      assignments: {
        include: {
          staff: {
            select: {
              id: true, firstName: true, lastName: true,
              employeeNo: true, photoUrl: true,
            },
          },
        },
      },
    },
  });
}

export async function listDutiesForStaff(staffId: string) {
  return db.dutyAssignment.findMany({
    where: { staffId },
    orderBy: [{ duty: { date: "desc" } }],
    include: { duty: true },
  });
}

export async function createDuty(input: DutyInput) {
  const created = await db.$transaction(async (tx) => {
    const duty = await tx.duty.create({
      data: {
        title: input.title,
        type: input.type,
        date: dayOnly(input.date),
        startTime: input.startTime,
        endTime: input.endTime,
        location: input.location,
        notes: input.notes,
        status: "PLANNED",
      },
    });
    await tx.dutyAssignment.createMany({
      data: input.staffIds.map((sid) => ({ dutyId: duty.id, staffId: sid })),
    });
    return duty;
  });
  await recordAudit({
    action: "duty.create",
    entity: "Duty",
    entityId: created.id,
    after: { ...created, staffIds: input.staffIds },
  });
  return created;
}

export async function setDutyStatus(id: string, status: DutyStatus) {
  const before = await db.duty.findUnique({ where: { id } });
  if (!before) throw new Error("Duty not found");
  const updated = await db.duty.update({ where: { id }, data: { status } });
  await recordAudit({
    action: `duty.status.${status.toLowerCase()}`,
    entity: "Duty",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteDuty(id: string) {
  const before = await db.duty.findUnique({ where: { id }, include: { assignments: true } });
  if (!before) throw new Error("Duty not found");
  await db.duty.delete({ where: { id } });
  await recordAudit({
    action: "duty.delete",
    entity: "Duty",
    entityId: id,
    before,
  });
}
