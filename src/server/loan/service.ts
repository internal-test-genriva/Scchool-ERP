import { z } from "zod";
import type { LoanStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const loanStatusOptions = [
  "REQUESTED",
  "APPROVED",
  "DISBURSED",
  "CLOSED",
  "CANCELLED",
] as const;

const rupeesToPaise = z
  .union([z.string(), z.number()])
  .transform((v) => {
    const n = typeof v === "string" ? Number(v) : v;
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  });

export const loanSchema = z
  .object({
    staffId: z.string().min(1),
    principal: rupeesToPaise,
    tenureMonths: z.coerce.number().int().min(1).max(120),
    reason: z.string().trim().max(300).optional().or(z.literal("")).transform((v) => (v ? v : null)),
    startYear: z.coerce.number().int().min(2000).max(2100).optional().nullable(),
    startMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
  })
  .refine((v) => v.principal > 0, {
    message: "Principal must be greater than 0",
    path: ["principal"],
  });

export type LoanInput = z.infer<typeof loanSchema>;

export async function listLoans(params: {
  status?: LoanStatus;
  staffId?: string;
  q?: string;
}) {
  const where: Prisma.LoanWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.staffId) where.staffId = params.staffId;
  if (params.q) {
    where.staff = {
      OR: [
        { firstName: { contains: params.q, mode: "insensitive" } },
        { lastName: { contains: params.q, mode: "insensitive" } },
        { employeeNo: { contains: params.q, mode: "insensitive" } },
      ],
    };
  }

  return db.loan.findMany({
    where,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      staff: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeNo: true,
          designation: true,
          photoUrl: true,
        },
      },
      repayments: { select: { id: true, year: true, month: true, amountPaise: true } },
    },
  });
}

export async function listLoansForStaff(staffId: string) {
  return db.loan.findMany({
    where: { staffId },
    orderBy: { createdAt: "desc" },
    include: { repayments: { orderBy: [{ year: "asc" }, { month: "asc" }] } },
  });
}

export async function getLoan(id: string) {
  return db.loan.findUnique({
    where: { id },
    include: {
      staff: true,
      repayments: { orderBy: [{ year: "asc" }, { month: "asc" }] },
    },
  });
}

export async function createLoan(input: LoanInput) {
  const emiPaise = Math.round(input.principal / input.tenureMonths);

  const created = await db.loan.create({
    data: {
      staffId: input.staffId,
      principalPaise: input.principal,
      tenureMonths: input.tenureMonths,
      emiPaise,
      reason: input.reason ?? null,
      startYear: input.startYear ?? null,
      startMonth: input.startMonth ?? null,
      status: "REQUESTED",
    },
  });
  await recordAudit({
    action: "loan.create",
    entity: "Loan",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function setLoanStatus(id: string, status: LoanStatus) {
  const before = await db.loan.findUnique({ where: { id } });
  if (!before) throw new Error("Loan not found");

  const data: Prisma.LoanUpdateInput = { status };
  if (status === "APPROVED" && !before.approvedAt) data.approvedAt = new Date();
  if (status === "DISBURSED" && !before.disbursedAt) {
    data.disbursedAt = new Date();
    // If no start month specified, default to next month
    if (!before.startYear || !before.startMonth) {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      data.startYear = next.getFullYear();
      data.startMonth = next.getMonth() + 1;
    }
  }
  if (status === "CLOSED" && !before.closedAt) data.closedAt = new Date();

  const updated = await db.loan.update({ where: { id }, data });
  await recordAudit({
    action: `loan.${status.toLowerCase()}`,
    entity: "Loan",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteLoan(id: string) {
  const before = await db.loan.findUnique({ where: { id } });
  if (!before) throw new Error("Loan not found");
  if (before.status === "DISBURSED" || before.status === "CLOSED") {
    throw new Error("Cannot delete a disbursed or closed loan. Cancel it first.");
  }
  await db.loan.delete({ where: { id } });
  await recordAudit({
    action: "loan.delete",
    entity: "Loan",
    entityId: id,
    before,
  });
}

/**
 * For a given payroll month, returns the per-staff EMI to deduct.
 * Stops deducting once total repayments ≥ principal.
 */
export async function emiDueForMonth(
  staffId: string,
  year: number,
  month: number,
): Promise<{ loanId: string; emiPaise: number }[]> {
  const active = await db.loan.findMany({
    where: {
      staffId,
      status: "DISBURSED",
      OR: [
        { startYear: { lt: year } },
        { startYear: year, startMonth: { lte: month } },
      ],
    },
    include: { repayments: true },
  });

  const out: { loanId: string; emiPaise: number }[] = [];
  for (const loan of active) {
    const repaid = loan.repayments.reduce((s, r) => s + r.amountPaise, 0);
    if (repaid >= loan.principalPaise) continue;
    // Skip if already a repayment exists for this year/month
    const already = loan.repayments.some((r) => r.year === year && r.month === month);
    if (already) continue;
    // Last EMI may be less if it would over-recover
    const remaining = loan.principalPaise - repaid;
    const due = Math.min(loan.emiPaise, remaining);
    out.push({ loanId: loan.id, emiPaise: due });
  }
  return out;
}

/**
 * Record an EMI repayment from a payroll row. Closes loan when fully repaid.
 */
export async function recordRepayment(
  loanId: string,
  payrollId: string,
  year: number,
  month: number,
  amountPaise: number,
) {
  await db.$transaction(async (tx) => {
    await tx.loanRepayment.upsert({
      where: { loanId_year_month: { loanId, year, month } },
      update: { amountPaise, payrollId },
      create: { loanId, payrollId, year, month, amountPaise },
    });
    const loan = await tx.loan.findUnique({
      where: { id: loanId },
      include: { repayments: true },
    });
    if (!loan) return;
    const total = loan.repayments.reduce((s, r) => s + r.amountPaise, 0) + amountPaise;
    if (total >= loan.principalPaise && loan.status !== "CLOSED") {
      await tx.loan.update({
        where: { id: loanId },
        data: { status: "CLOSED", closedAt: new Date() },
      });
    }
  });
}

export function loanSummary(loan: { principalPaise: number; repayments: { amountPaise: number }[] }) {
  const repaid = loan.repayments.reduce((s, r) => s + r.amountPaise, 0);
  return {
    repaidPaise: repaid,
    outstandingPaise: Math.max(0, loan.principalPaise - repaid),
    progress: loan.principalPaise > 0 ? Math.min(100, Math.round((repaid / loan.principalPaise) * 100)) : 0,
  };
}
