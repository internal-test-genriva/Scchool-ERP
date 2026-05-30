import { z } from "zod";
import type { Prisma, StudentLeaveStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getActiveAcademicYear } from "@/server/academic-year/service";

export const leaveStatuses = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
export const appliedByOptions = ["PARENT", "STUDENT", "ADMIN"] as const;

export const leaveApplySchema = z.object({
  studentId: z.string().min(1),
  fromDate: z.string().min(1),
  toDate: z.string().min(1),
  reason: z.string().min(2).max(1000),
  appliedBy: z.enum(appliedByOptions).default("PARENT"),
  appliedByName: z.string().max(80).optional().nullable(),
  attachmentUrl: z.string().url().optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type LeaveApplyInput = z.infer<typeof leaveApplySchema>;

function daysBetween(from: Date, to: Date) {
  const ms = to.getTime() - from.getTime();
  return Math.max(1, Math.round(ms / 86400_000) + 1);
}

export async function listLeaveApplications(params: {
  status?: StudentLeaveStatus;
  studentId?: string;
  from?: Date;
  to?: Date;
}) {
  const where: Prisma.StudentLeaveApplicationWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.studentId) where.studentId = params.studentId;
  if (params.from && params.to) where.fromDate = { gte: params.from, lte: params.to };

  return db.studentLeaveApplication.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          admissionNo: true,
          photoUrl: true,
          enrollments: {
            include: { section: { include: { class: true } } },
            take: 1,
            orderBy: { createdAt: "desc" },
          },
        },
      },
      approvals: { include: { approver: { select: { firstName: true, lastName: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
}

export async function leaveStats() {
  const [pending, approved, rejected] = await Promise.all([
    db.studentLeaveApplication.count({ where: { status: "PENDING" } }),
    db.studentLeaveApplication.count({ where: { status: "APPROVED" } }),
    db.studentLeaveApplication.count({ where: { status: "REJECTED" } }),
  ]);
  return { pending, approved, rejected };
}

export async function applyLeave(input: LeaveApplyInput) {
  const from = new Date(`${input.fromDate}T00:00:00.000Z`);
  const to = new Date(`${input.toDate}T00:00:00.000Z`);
  if (to.getTime() < from.getTime()) throw new Error("To date cannot be before from date");
  const daysCount = daysBetween(from, to);

  const created = await db.studentLeaveApplication.create({
    data: {
      studentId: input.studentId,
      fromDate: from,
      toDate: to,
      daysCount,
      reason: input.reason.trim(),
      appliedBy: input.appliedBy,
      appliedByName: input.appliedByName ?? null,
      attachmentUrl: input.attachmentUrl ?? null,
      status: "PENDING",
    },
  });

  await recordAudit({
    action: "student_leave.apply",
    entity: "StudentLeaveApplication",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function decideLeave(
  id: string,
  approverId: string,
  status: "APPROVED" | "REJECTED",
  comment?: string,
) {
  const before = await db.studentLeaveApplication.findUnique({ where: { id } });
  if (!before) throw new Error("Application not found");
  if (before.status !== "PENDING") throw new Error("Already decided");

  const activeYear = await getActiveAcademicYear();

  const updated = await db.$transaction(async (tx) => {
    const next = await tx.studentLeaveApplication.update({
      where: { id },
      data: {
        status,
        actedAt: new Date(),
        rejectionReason: status === "REJECTED" ? (comment ?? null) : null,
      },
    });

    await tx.studentLeaveApproval.create({
      data: {
        applicationId: id,
        approverId,
        status,
        comment: comment ?? null,
      },
    });

    // On approval, mark daily attendance as EXCUSED for the date range.
    if (status === "APPROVED" && activeYear) {
      const start = new Date(before.fromDate);
      const end = new Date(before.toDate);
      const records: Array<{ studentId: string; academicYearId: string; date: Date; status: "EXCUSED" }> = [];
      for (let d = new Date(start); d.getTime() <= end.getTime(); d.setUTCDate(d.getUTCDate() + 1)) {
        records.push({
          studentId: before.studentId,
          academicYearId: activeYear.id,
          date: new Date(d),
          status: "EXCUSED",
        });
      }
      // delete existing attendance in range first, then bulk-create EXCUSED
      await tx.attendance.deleteMany({
        where: {
          studentId: before.studentId,
          date: { gte: start, lte: end },
        },
      });
      if (records.length > 0) {
        await tx.attendance.createMany({ data: records, skipDuplicates: true });
      }
    }

    return next;
  }, { timeout: 30_000, maxWait: 30_000 });

  await recordAudit({
    action: `student_leave.${status.toLowerCase()}`,
    entity: "StudentLeaveApplication",
    entityId: id,
    before,
    after: updated,
  });

  return updated;
}

export async function cancelLeave(id: string) {
  const before = await db.studentLeaveApplication.findUnique({ where: { id } });
  if (!before) throw new Error("Application not found");
  const updated = await db.studentLeaveApplication.update({
    where: { id },
    data: { status: "CANCELLED", actedAt: new Date() },
  });
  await recordAudit({
    action: "student_leave.cancel",
    entity: "StudentLeaveApplication",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function leavesForStudent(studentId: string) {
  return db.studentLeaveApplication.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    include: {
      approvals: { include: { approver: { select: { firstName: true, lastName: true } } } },
    },
  });
}
