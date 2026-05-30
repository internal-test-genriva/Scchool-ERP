import { z } from "zod";
import type { DirectPaymentMethod, DirectPaymentReason } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const directPaymentMethods = ["CASH", "CHEQUE", "ONLINE", "BANK_TRANSFER", "UPI"] as const;
export const directPaymentReasons = [
  "ADVANCE", "REIMBURSEMENT", "BONUS", "FESTIVAL_BONUS", "ARREARS", "OTHER",
] as const;

export const directPaymentSchema = z.object({
  staffId: z.string().min(1),
  reason: z.enum(directPaymentReasons),
  amountRupees: z.coerce.number().min(1).max(10_000_000),
  method: z.enum(directPaymentMethods),
  paidAt: z.string().min(1),
  reference: z.string().max(80).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
});

export type DirectPaymentInput = z.infer<typeof directPaymentSchema>;

export async function listDirectPayments(params: { staffId?: string; from?: Date; to?: Date } = {}) {
  return db.directPayment.findMany({
    where: {
      ...(params.staffId ? { staffId: params.staffId } : {}),
      ...(params.from && params.to ? { paidAt: { gte: params.from, lte: params.to } } : {}),
    },
    include: {
      staff: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeNo: true,
          photoUrl: true,
          designation: true,
        },
      },
    },
    orderBy: { paidAt: "desc" },
    take: 200,
  });
}

export async function createDirectPayment(input: DirectPaymentInput) {
  const created = await db.directPayment.create({
    data: {
      staffId: input.staffId,
      reason: input.reason as DirectPaymentReason,
      amountPaise: Math.round(input.amountRupees * 100),
      method: input.method as DirectPaymentMethod,
      paidAt: new Date(`${input.paidAt}T00:00:00.000Z`),
      reference: input.reference ?? null,
      description: input.description ?? null,
    },
  });
  await recordAudit({
    action: "direct_payment.create",
    entity: "DirectPayment",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteDirectPayment(id: string) {
  const before = await db.directPayment.findUnique({ where: { id } });
  if (!before) return;
  await db.directPayment.delete({ where: { id } });
  await recordAudit({
    action: "direct_payment.delete",
    entity: "DirectPayment",
    entityId: id,
    before,
  });
}

export async function directPaymentStats() {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const rows = await db.directPayment.findMany({
    where: { paidAt: { gte: monthStart } },
    select: { amountPaise: true, reason: true },
  });
  const totalPaise = rows.reduce((t, r) => t + r.amountPaise, 0);
  const byReason: Record<string, number> = {};
  for (const r of rows) {
    byReason[r.reason] = (byReason[r.reason] ?? 0) + r.amountPaise;
  }
  return { totalPaise, count: rows.length, byReason };
}
