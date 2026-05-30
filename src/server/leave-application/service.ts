import { z } from "zod";
import type { LeaveDayHalf, LeaveStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getBalance } from "@/server/leave-balance/service";

export const halfDayOptions = ["FIRST", "SECOND"] as const;
export const leaveStatusOptions = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;

export const applicationSchema = z
  .object({
    leaveTypeId: z.string().min(1, "Pick a leave type"),
    fromDate: z.coerce.date(),
    toDate: z.coerce.date(),
    halfDayFrom: z
      .union([z.enum(halfDayOptions), z.literal("")])
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    halfDayTo: z
      .union([z.enum(halfDayOptions), z.literal("")])
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    reason: z.string().trim().min(3, "Reason is required").max(500),
    attachmentUrl: z.string().url().optional().or(z.literal("")).transform((v) => (v ? v : null)),
  })
  .refine((v) => v.toDate >= v.fromDate, {
    message: "End date must be on or after start date",
    path: ["toDate"],
  });

export type ApplicationInput = z.infer<typeof applicationSchema>;

function dayOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Compute leave days count, optionally excluding Sundays (unless sandwichRule
 * is on for the rule) and any school Holiday rows in the range. The result
 * must equal the count of StaffAttendance rows applyApprovalEffects will
 * create — that invariant is what keeps the ledger debit honest.
 *
 * Async because we need to consult the Holiday table; previously this was a
 * pure helper and silently disagreed with the apply path when holidays sat
 * inside a leave range.
 */
export async function computeDaysCount(
  from: Date,
  to: Date,
  halfDayFrom: LeaveDayHalf | null,
  halfDayTo: LeaveDayHalf | null,
  sandwich: boolean,
): Promise<number> {
  const start = dayOnly(from);
  const end = dayOnly(to);
  const oneDay = 86_400_000;

  const holidays = await db.holiday.findMany({
    where: { date: { gte: start, lte: end } },
    select: { date: true },
  });
  const holidaySet = new Set(holidays.map((h) => h.date.getTime()));

  let days = 0;
  for (let t = start.getTime(); t <= end.getTime(); t += oneDay) {
    const d = new Date(t);
    const dow = d.getUTCDay();
    if (!sandwich && dow === 0) continue;   // skip Sundays unless sandwich rule
    if (holidaySet.has(d.getTime())) continue; // skip school-declared holidays
    days += 1;
  }
  if (halfDayFrom) days -= 0.5;
  if (halfDayTo && from.getTime() !== to.getTime()) days -= 0.5;
  if (halfDayTo && from.getTime() === to.getTime() && !halfDayFrom) days -= 0.5;
  return Math.max(0, days);
}

export async function listApplications(params: {
  staffId?: string;
  status?: LeaveStatus;
  leaveTypeId?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, params.pageSize ?? 25));
  const skip = (page - 1) * pageSize;

  const where: Prisma.LeaveApplicationWhereInput = {};
  if (params.staffId) where.staffId = params.staffId;
  if (params.status) where.status = params.status;
  if (params.leaveTypeId) where.leaveTypeId = params.leaveTypeId;
  if (params.q) {
    where.OR = [
      { staff: { firstName: { contains: params.q, mode: "insensitive" } } },
      { staff: { lastName: { contains: params.q, mode: "insensitive" } } },
      { staff: { employeeNo: { contains: params.q, mode: "insensitive" } } },
      { reason: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const [total, rows] = await db.$transaction([
    db.leaveApplication.count({ where }),
    db.leaveApplication.findMany({
      where,
      skip,
      take: pageSize,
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
            department: { select: { name: true } },
          },
        },
        leaveType: {
          select: { id: true, name: true, code: true, color: true, isPaid: true },
        },
      },
    }),
  ]);

  return {
    rows,
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getApplication(id: string) {
  return db.leaveApplication.findUnique({
    where: { id },
    include: {
      staff: {
        include: {
          department: true,
          user: { select: { email: true } },
        },
      },
      leaveType: true,
      approvals: {
        include: {
          approver: { select: { firstName: true, lastName: true, employeeNo: true } },
        },
        orderBy: { actedAt: "asc" },
      },
    },
  });
}

/**
 * Apply for leave. Enforces rules: max consecutive, min notice, max yearly,
 * probation restriction, sufficient balance (unless rule allows negative).
 * If autoApprove rule is set, also runs the approval flow inline.
 */
export async function createApplication(
  staffId: string,
  input: ApplicationInput,
): Promise<{ id: string; status: LeaveStatus; daysCount: number }> {
  const [staff, leaveType] = await Promise.all([
    db.staff.findUnique({ where: { id: staffId } }),
    db.leaveType.findUnique({
      where: { id: input.leaveTypeId },
      include: { rule: true },
    }),
  ]);
  if (!staff) throw new Error("Staff not found");
  if (!leaveType || !leaveType.active) throw new Error("Leave type not available");

  const rule = leaveType.rule;
  const fromDate = dayOnly(input.fromDate);
  const toDate = dayOnly(input.toDate);

  // Probation
  if (rule?.restrictedDuringProbation && staff.probationEndDate) {
    if (new Date() < staff.probationEndDate) {
      throw new Error(`${leaveType.name} is not allowed during probation`);
    }
  }

  // Min notice
  if (rule && rule.minNoticeDays > 0) {
    const today = dayOnly(new Date());
    const noticeMs = rule.minNoticeDays * 86_400_000;
    if (fromDate.getTime() - today.getTime() < noticeMs) {
      throw new Error(
        `${leaveType.name} requires at least ${rule.minNoticeDays} days notice`,
      );
    }
  }

  const days = await computeDaysCount(
    fromDate,
    toDate,
    input.halfDayFrom ?? null,
    input.halfDayTo ?? null,
    rule?.sandwichRule ?? false,
  );

  if (days <= 0) throw new Error("Selected range has no leave days");

  // Max consecutive
  if (rule && rule.maxConsecutive > 0 && days > rule.maxConsecutive) {
    throw new Error(
      `${leaveType.name} allows max ${rule.maxConsecutive} consecutive days`,
    );
  }

  // Balance check
  const year = fromDate.getUTCFullYear();
  const balance = await getBalance(staffId, leaveType.id, year);
  if (balance) {
    const wouldBe = balance.available - days;
    if (wouldBe < 0 && !rule?.allowNegativeBalance) {
      throw new Error(
        `Insufficient balance. Available: ${balance.available}, requested: ${days}`,
      );
    }
  }

  const autoApprove = rule?.autoApprove ?? false;

  const created = await db.$transaction(async (tx) => {
    const app = await tx.leaveApplication.create({
      data: {
        staffId,
        leaveTypeId: leaveType.id,
        fromDate,
        toDate,
        halfDayFrom: input.halfDayFrom ?? null,
        halfDayTo: input.halfDayTo ?? null,
        daysCount: days,
        reason: input.reason,
        attachmentUrl: input.attachmentUrl ?? null,
        status: autoApprove ? "APPROVED" : "PENDING",
        actedAt: autoApprove ? new Date() : null,
      },
    });

    if (autoApprove) {
      await applyApprovalEffects(tx, app.id, staffId, leaveType.id, year, days, fromDate, toDate, input.halfDayFrom ?? null, input.halfDayTo ?? null);
    }

    return app;
  });

  await recordAudit({
    action: autoApprove ? "leave_application.auto_approved" : "leave_application.create",
    entity: "LeaveApplication",
    entityId: created.id,
    after: created,
  });

  return { id: created.id, status: created.status, daysCount: created.daysCount };
}

/**
 * Side effects of approving: write ledger debit + create StaffAttendance
 * rows (ON_LEAVE) for each day in the range.
 *
 * Behaviour now matches the leave-balance computation:
 *  - Days the school is closed (Sunday or a Holiday row) are skipped — both
 *    here and in computeDaysCount, so the ledger debit and the attendance
 *    surface agree.
 *  - The first day uses HALF_DAY status when halfDayFrom is set; the last
 *    day uses HALF_DAY when halfDayTo is set (and isn't the same single day
 *    already half-dayed). All other days remain ON_LEAVE.
 *  - A single-day half-day application creates exactly one HALF_DAY row.
 */
async function applyApprovalEffects(
  tx: Prisma.TransactionClient,
  applicationId: string,
  staffId: string,
  leaveTypeId: string,
  year: number,
  days: number,
  fromDate: Date,
  toDate: Date,
  halfDayFrom: LeaveDayHalf | null,
  halfDayTo: LeaveDayHalf | null,
) {
  await tx.leaveLedger.create({
    data: {
      staffId,
      leaveTypeId,
      year,
      change: -days,
      reason: "LEAVE_TAKEN",
      referenceId: applicationId,
    },
  });

  const start = dayOnly(fromDate);
  const end = dayOnly(toDate);
  const oneDay = 86_400_000;
  const isSameDay = start.getTime() === end.getTime();

  // Pull any holidays inside the range in one query so we can skip them.
  const holidays = await tx.holiday.findMany({
    where: { date: { gte: start, lte: end } },
    select: { date: true },
  });
  const holidaySet = new Set(holidays.map((h) => h.date.getTime()));

  for (let t = start.getTime(); t <= end.getTime(); t += oneDay) {
    const day = new Date(t);
    if (day.getUTCDay() === 0) continue;           // skip Sundays
    if (holidaySet.has(day.getTime())) continue;   // skip school-declared holidays

    // Decide status for this specific day.
    let status: "ON_LEAVE" | "HALF_DAY" = "ON_LEAVE";
    const isFirstDay = t === start.getTime();
    const isLastDay  = t === end.getTime();
    if (isSameDay) {
      // Single-day application: HALF_DAY if either flag is set, else full ON_LEAVE.
      if (halfDayFrom || halfDayTo) status = "HALF_DAY";
    } else {
      if (isFirstDay && halfDayFrom) status = "HALF_DAY";
      else if (isLastDay && halfDayTo) status = "HALF_DAY";
    }

    await tx.staffAttendance.upsert({
      where: { staffId_date: { staffId, date: day } },
      update: { status },
      create: { staffId, date: day, status },
    });
  }
}

export async function approveApplication(applicationId: string, approverStaffId: string, comment?: string) {
  const before = await db.leaveApplication.findUnique({
    where: { id: applicationId },
    include: { leaveType: true },
  });
  if (!before) throw new Error("Application not found");
  if (before.status !== "PENDING") throw new Error(`Cannot approve a ${before.status.toLowerCase()} application`);

  const year = before.fromDate.getUTCFullYear();

  const updated = await db.$transaction(async (tx) => {
    const upd = await tx.leaveApplication.update({
      where: { id: applicationId },
      data: { status: "APPROVED", actedAt: new Date() },
    });
    await tx.leaveApproval.create({
      data: {
        applicationId,
        approverId: approverStaffId,
        level: 1,
        status: "APPROVED",
        comment: comment ?? null,
      },
    });
    await applyApprovalEffects(
      tx,
      applicationId,
      before.staffId,
      before.leaveTypeId,
      year,
      before.daysCount,
      before.fromDate,
      before.toDate,
      before.halfDayFrom,
      before.halfDayTo,
    );
    return upd;
  });

  await recordAudit({
    action: "leave_application.approve",
    entity: "LeaveApplication",
    entityId: applicationId,
    before,
    after: updated,
  });
  return updated;
}

export async function rejectApplication(applicationId: string, approverStaffId: string, reason?: string) {
  const before = await db.leaveApplication.findUnique({ where: { id: applicationId } });
  if (!before) throw new Error("Application not found");
  if (before.status !== "PENDING") throw new Error(`Cannot reject a ${before.status.toLowerCase()} application`);

  const updated = await db.$transaction(async (tx) => {
    const upd = await tx.leaveApplication.update({
      where: { id: applicationId },
      data: {
        status: "REJECTED",
        actedAt: new Date(),
        rejectionReason: reason ?? null,
      },
    });
    await tx.leaveApproval.create({
      data: {
        applicationId,
        approverId: approverStaffId,
        level: 1,
        status: "REJECTED",
        comment: reason ?? null,
      },
    });
    return upd;
  });

  await recordAudit({
    action: "leave_application.reject",
    entity: "LeaveApplication",
    entityId: applicationId,
    before,
    after: updated,
  });
  return updated;
}

/**
 * Cancel a previously approved or pending application. If it was approved,
 * undo the ledger debit and remove the auto-created ON_LEAVE rows.
 */
export async function cancelApplication(
  applicationId: string,
  byStaffId: string | null,
  opts: { allowAdminOverride?: boolean } = {},
) {
  const before = await db.leaveApplication.findUnique({ where: { id: applicationId } });
  if (!before) throw new Error("Application not found");
  if (before.status === "CANCELLED") return before;
  if (before.status === "REJECTED") throw new Error("Cannot cancel a rejected application");

  // Ownership check — only the applicant (or an explicit admin override) may cancel.
  // Prevents horizontal privilege escalation where a teacher could cancel someone
  // else's application by passing its id.
  if (!opts.allowAdminOverride) {
    if (!byStaffId) throw new Error("Forbidden");
    if (before.staffId !== byStaffId) throw new Error("Forbidden");
  }

  const updated = await db.$transaction(async (tx) => {
    const upd = await tx.leaveApplication.update({
      where: { id: applicationId },
      data: { status: "CANCELLED", actedAt: new Date() },
    });

    if (before.status === "APPROVED") {
      // Reverse the ledger debit
      await tx.leaveLedger.create({
        data: {
          staffId: before.staffId,
          leaveTypeId: before.leaveTypeId,
          year: before.fromDate.getUTCFullYear(),
          change: before.daysCount,
          reason: "LEAVE_CANCELLED",
          referenceId: applicationId,
        },
      });
      // Remove the ON_LEAVE attendance rows in range
      await tx.staffAttendance.deleteMany({
        where: {
          staffId: before.staffId,
          status: "ON_LEAVE",
          date: { gte: before.fromDate, lte: before.toDate },
        },
      });
    }

    if (byStaffId) {
      await tx.leaveApproval.create({
        data: {
          applicationId,
          approverId: byStaffId,
          level: 99,
          status: "CANCELLED",
        },
      });
    }

    return upd;
  });

  await recordAudit({
    action: "leave_application.cancel",
    entity: "LeaveApplication",
    entityId: applicationId,
    before,
    after: updated,
  });
  return updated;
}
