import { z } from "zod";
import type { AdjustmentKind, AdjustmentStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const adjustmentKinds = ["BONUS", "REIMBURSEMENT", "DEDUCTION"] as const;
export const adjustmentStatuses = ["PENDING", "APPLIED", "CANCELLED"] as const;

const rupeesToPaise = z
  .union([z.string(), z.number()])
  .transform((v) => {
    const n = typeof v === "string" ? Number(v) : v;
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(n * 100);
  });

export const adjustmentSchema = z.object({
  staffId: z.string().min(1),
  kind: z.enum(adjustmentKinds),
  amount: rupeesToPaise,
  reason: z.string().trim().min(2, "Reason is required").max(300),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});

export type AdjustmentInput = z.infer<typeof adjustmentSchema>;

export async function listAdjustments(params: {
  status?: AdjustmentStatus;
  kind?: AdjustmentKind;
  year?: number;
  month?: number;
  staffId?: string;
  q?: string;
}) {
  const where: Prisma.PayrollAdjustmentWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.kind) where.kind = params.kind;
  if (params.year) where.year = params.year;
  if (params.month) where.month = params.month;
  if (params.staffId) where.staffId = params.staffId;
  if (params.q) {
    where.OR = [
      { reason: { contains: params.q, mode: "insensitive" } },
      { staff: { firstName: { contains: params.q, mode: "insensitive" } } },
      { staff: { lastName: { contains: params.q, mode: "insensitive" } } },
      { staff: { employeeNo: { contains: params.q, mode: "insensitive" } } },
    ];
  }

  return db.payrollAdjustment.findMany({
    where,
    orderBy: [{ status: "asc" }, { year: "desc" }, { month: "desc" }, { createdAt: "desc" }],
    include: {
      staff: {
        select: {
          id: true, firstName: true, lastName: true, employeeNo: true,
          designation: true, photoUrl: true,
        },
      },
    },
  });
}

export async function listAdjustmentsForStaff(staffId: string) {
  return db.payrollAdjustment.findMany({
    where: { staffId },
    orderBy: [{ year: "desc" }, { month: "desc" }, { createdAt: "desc" }],
  });
}

export async function createAdjustment(input: AdjustmentInput) {
  if (input.amount <= 0) throw new Error("Amount must be positive");
  const created = await db.payrollAdjustment.create({ data: {
    staffId: input.staffId,
    kind: input.kind,
    amountPaise: input.amount,
    reason: input.reason,
    year: input.year,
    month: input.month,
    status: "PENDING",
  }});
  await recordAudit({
    action: "payroll_adjustment.create",
    entity: "PayrollAdjustment",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function cancelAdjustment(id: string) {
  const before = await db.payrollAdjustment.findUnique({ where: { id } });
  if (!before) throw new Error("Adjustment not found");
  if (before.status === "APPLIED") throw new Error("Cannot cancel an applied adjustment. Cancel the payroll first.");
  const updated = await db.payrollAdjustment.update({
    where: { id },
    data: { status: "CANCELLED" },
  });
  await recordAudit({
    action: "payroll_adjustment.cancel",
    entity: "PayrollAdjustment",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteAdjustment(id: string) {
  const before = await db.payrollAdjustment.findUnique({ where: { id } });
  if (!before) throw new Error("Adjustment not found");
  if (before.status === "APPLIED") throw new Error("Cannot delete an applied adjustment");
  await db.payrollAdjustment.delete({ where: { id } });
  await recordAudit({
    action: "payroll_adjustment.delete",
    entity: "PayrollAdjustment",
    entityId: id,
    before,
  });
}

/**
 * Return the net sum (additions - deductions) of pending adjustments for a
 * given staff/year/month, plus the list of ids to mark applied later.
 */
export async function pendingForMonth(staffId: string, year: number, month: number) {
  const rows = await db.payrollAdjustment.findMany({
    where: { staffId, year, month, status: "PENDING" },
  });
  let additionPaise = 0;
  let deductionPaise = 0;
  for (const r of rows) {
    if (r.kind === "BONUS" || r.kind === "REIMBURSEMENT") additionPaise += r.amountPaise;
    else if (r.kind === "DEDUCTION") deductionPaise += r.amountPaise;
  }
  return { rows, additionPaise, deductionPaise };
}

export async function markApplied(ids: string[], payrollId: string) {
  if (ids.length === 0) return;
  await db.payrollAdjustment.updateMany({
    where: { id: { in: ids } },
    data: { status: "APPLIED", appliedAt: new Date(), payrollId },
  });
}
