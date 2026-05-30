import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const COLORS = ["blue", "emerald", "amber", "rose", "violet", "cyan", "pink"] as const;

export const leaveTypeSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(60),
  code: z
    .string()
    .trim()
    .min(1, "Code is required")
    .max(8)
    .regex(/^[A-Z0-9_]+$/, "Use uppercase letters, numbers or '_'"),
  description: z.string().trim().max(300).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  color: z.enum(COLORS).default("blue"),
  isPaid: z.coerce.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(100),
  active: z.coerce.boolean().default(true),
});

export type LeaveTypeInput = z.infer<typeof leaveTypeSchema>;

export async function listLeaveTypes(opts: { activeOnly?: boolean } = {}) {
  return db.leaveType.findMany({
    where: opts.activeOnly ? { active: true } : {},
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      rule: true,
      _count: { select: { applications: true, assignments: true } },
    },
  });
}

export async function getLeaveType(id: string) {
  return db.leaveType.findUnique({
    where: { id },
    include: { rule: true },
  });
}

export async function createLeaveType(input: LeaveTypeInput) {
  const clash = await db.leaveType.findFirst({
    where: { OR: [{ name: input.name }, { code: input.code }] },
  });
  if (clash) throw new Error("Name or code already in use");

  const created = await db.leaveType.create({ data: input });
  await recordAudit({
    action: "leave_type.create",
    entity: "LeaveType",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateLeaveType(id: string, input: LeaveTypeInput) {
  const before = await db.leaveType.findUnique({ where: { id } });
  if (!before) throw new Error("Leave type not found");

  if (before.name !== input.name || before.code !== input.code) {
    const clash = await db.leaveType.findFirst({
      where: {
        AND: [
          { id: { not: id } },
          { OR: [{ name: input.name }, { code: input.code }] },
        ],
      },
    });
    if (clash) throw new Error("Name or code already in use");
  }

  const updated = await db.leaveType.update({
    where: { id },
    data: input,
  });
  await recordAudit({
    action: "leave_type.update",
    entity: "LeaveType",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteLeaveType(id: string) {
  const lt = await db.leaveType.findUnique({
    where: { id },
    include: {
      _count: { select: { applications: true, assignments: true, ledger: true } },
    },
  });
  if (!lt) throw new Error("Leave type not found");
  const total = lt._count.applications + lt._count.assignments + lt._count.ledger;
  if (total > 0) {
    throw new Error(
      "Leave type is in use. Deactivate instead of deleting to preserve history.",
    );
  }
  await db.leaveType.delete({ where: { id } });
  await recordAudit({
    action: "leave_type.delete",
    entity: "LeaveType",
    entityId: id,
    before: lt,
  });
}
