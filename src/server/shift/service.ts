import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const SHIFT_COLORS = ["blue", "emerald", "amber", "rose", "violet", "cyan", "pink"] as const;

export const shiftSchema = z.object({
  name: z.string().trim().min(2).max(60),
  code: z.string().trim().min(1).max(12).regex(/^[A-Z0-9_-]+$/, "Use uppercase letters, numbers, '-' or '_'"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24h"),
  endTime:   z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24h"),
  graceMinutes: z.coerce.number().int().min(0).max(120).default(10),
  color: z.enum(SHIFT_COLORS).default("blue"),
  active: z.coerce.boolean().default(true),
  notes: z.string().trim().max(300).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type ShiftInput = z.infer<typeof shiftSchema>;

export async function listShifts(opts: { activeOnly?: boolean } = {}) {
  return db.shift.findMany({
    where: opts.activeOnly ? { active: true } : {},
    orderBy: [{ active: "desc" }, { startTime: "asc" }, { name: "asc" }],
    include: { _count: { select: { assignments: true } } },
  });
}

export async function createShift(input: ShiftInput) {
  const clash = await db.shift.findFirst({
    where: { OR: [{ code: input.code }, { name: input.name }] },
  });
  if (clash) throw new Error("Name or code already in use");

  const created = await db.shift.create({ data: input });
  await recordAudit({
    action: "shift.create",
    entity: "Shift",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateShift(id: string, input: ShiftInput) {
  const before = await db.shift.findUnique({ where: { id } });
  if (!before) throw new Error("Shift not found");
  if (input.code !== before.code || input.name !== before.name) {
    const clash = await db.shift.findFirst({
      where: { AND: [{ id: { not: id } }, { OR: [{ code: input.code }, { name: input.name }] }] },
    });
    if (clash) throw new Error("Name or code already in use");
  }
  const updated = await db.shift.update({ where: { id }, data: input });
  await recordAudit({
    action: "shift.update",
    entity: "Shift",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteShift(id: string) {
  const shift = await db.shift.findUnique({
    where: { id },
    include: { _count: { select: { assignments: true } } },
  });
  if (!shift) throw new Error("Shift not found");
  if (shift._count.assignments > 0) {
    throw new Error("Shift has assignments. Deactivate instead.");
  }
  await db.shift.delete({ where: { id } });
  await recordAudit({
    action: "shift.delete",
    entity: "Shift",
    entityId: id,
    before: shift,
  });
}

// ─── Assignments ─────────────────────────────────────────────────────────

function dayOnly(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export const assignSchema = z.object({
  staffId: z.string().min(1),
  shiftId: z.string().min(1),
  date: z.coerce.date(),
  notes: z.string().trim().max(200).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type AssignInput = z.infer<typeof assignSchema>;

export const bulkAssignSchema = z.object({
  shiftId: z.string().min(1),
  staffIds: z.array(z.string()).min(1),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  skipWeeklyOffs: z.coerce.boolean().default(true),
});

export type BulkAssignInput = z.infer<typeof bulkAssignSchema>;

export async function assignShift(input: AssignInput) {
  const day = dayOnly(input.date);
  const result = await db.shiftAssignment.upsert({
    where: { staffId_date: { staffId: input.staffId, date: day } },
    update: { shiftId: input.shiftId, notes: input.notes ?? null },
    create: { staffId: input.staffId, shiftId: input.shiftId, date: day, notes: input.notes ?? null },
  });
  await recordAudit({
    action: "shift_assignment.upsert",
    entity: "ShiftAssignment",
    entityId: result.id,
    after: result,
  });
  return result;
}

export async function bulkAssignShifts(input: BulkAssignInput) {
  const start = dayOnly(input.fromDate);
  const end = dayOnly(input.toDate);
  const oneDay = 86_400_000;
  let created = 0;

  const records: Prisma.ShiftAssignmentCreateManyInput[] = [];
  for (let t = start.getTime(); t <= end.getTime(); t += oneDay) {
    const d = new Date(t);
    if (input.skipWeeklyOffs && d.getUTCDay() === 0) continue; // Skip Sundays
    for (const sid of input.staffIds) {
      records.push({ staffId: sid, shiftId: input.shiftId, date: d });
    }
  }

  // Use delete-then-createMany to overwrite existing assignments
  await db.$transaction(
    async (tx) => {
      await tx.shiftAssignment.deleteMany({
        where: {
          staffId: { in: input.staffIds },
          date: { gte: start, lte: end },
        },
      });
      const result = await tx.shiftAssignment.createMany({
        data: records,
        skipDuplicates: true,
      });
      created = result.count;
    },
    { timeout: 30_000, maxWait: 30_000 },
  );

  await recordAudit({
    action: "shift_assignment.bulk",
    entity: "ShiftAssignment",
    after: { shiftId: input.shiftId, staffCount: input.staffIds.length, count: created },
  });

  return { count: created };
}

export async function getShiftForStaffOnDate(staffId: string, date: Date) {
  return db.shiftAssignment.findUnique({
    where: { staffId_date: { staffId, date: dayOnly(date) } },
    include: { shift: true },
  });
}

export async function getAssignmentsForDate(date: Date) {
  return db.shiftAssignment.findMany({
    where: { date: dayOnly(date) },
    include: {
      shift: true,
      staff: {
        select: {
          id: true, firstName: true, lastName: true,
          employeeNo: true, photoUrl: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: [{ shift: { startTime: "asc" } }, { staff: { firstName: "asc" } }],
  });
}

export async function getAssignmentsForStaffRange(staffId: string, start: Date, end: Date) {
  return db.shiftAssignment.findMany({
    where: { staffId, date: { gte: dayOnly(start), lte: dayOnly(end) } },
    include: { shift: true },
    orderBy: { date: "asc" },
  });
}

export async function deleteAssignment(id: string) {
  const before = await db.shiftAssignment.findUnique({ where: { id } });
  if (!before) throw new Error("Assignment not found");
  await db.shiftAssignment.delete({ where: { id } });
  await recordAudit({
    action: "shift_assignment.delete",
    entity: "ShiftAssignment",
    entityId: id,
    before,
  });
}
