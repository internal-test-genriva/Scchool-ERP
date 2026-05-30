import { z } from "zod";
import type { ExitPassStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const exitPassStatuses = ["PENDING", "APPROVED", "ACTIVE", "RETURNED", "EXPIRED", "REJECTED"] as const;

export const exitPassCreateSchema = z.object({
  studentId: z.string().min(1),
  date: z.string().min(1),
  outTime: z.string().min(1).max(10),
  expectedReturnTime: z.string().max(10).optional().nullable(),
  reason: z.string().min(2).max(500),
  pickupBy: z.string().max(80).optional().nullable(),
  pickupContact: z.string().max(40).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export type ExitPassCreateInput = z.infer<typeof exitPassCreateSchema>;

export async function listExitPasses(params: { date?: Date; status?: ExitPassStatus; studentId?: string }) {
  const where: Prisma.ExitPassWhereInput = {};
  if (params.date) where.date = params.date;
  if (params.status) where.status = params.status;
  if (params.studentId) where.studentId = params.studentId;
  return db.exitPass.findMany({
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
      approver: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: [{ date: "desc" }, { outTime: "desc" }],
    take: 200,
  });
}

export async function createExitPass(input: ExitPassCreateInput) {
  const created = await db.exitPass.create({
    data: {
      studentId: input.studentId,
      date: new Date(`${input.date}T00:00:00.000Z`),
      outTime: input.outTime,
      expectedReturnTime: input.expectedReturnTime ?? null,
      reason: input.reason.trim(),
      pickupBy: input.pickupBy ?? null,
      pickupContact: input.pickupContact ?? null,
      notes: input.notes ?? null,
      status: "PENDING",
    },
  });
  await recordAudit({
    action: "exit_pass.create",
    entity: "ExitPass",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function approveExitPass(id: string, approverId: string) {
  const before = await db.exitPass.findUnique({ where: { id } });
  if (!before) throw new Error("Exit pass not found");
  const updated = await db.exitPass.update({
    where: { id },
    data: { status: "APPROVED", approverId },
  });
  await recordAudit({
    action: "exit_pass.approve",
    entity: "ExitPass",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function rejectExitPass(id: string, approverId: string, reason?: string) {
  const before = await db.exitPass.findUnique({ where: { id } });
  if (!before) throw new Error("Exit pass not found");
  const updated = await db.exitPass.update({
    where: { id },
    data: { status: "REJECTED", approverId, notes: reason ?? before.notes },
  });
  await recordAudit({
    action: "exit_pass.reject",
    entity: "ExitPass",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function markReturned(id: string, actualReturnTime: string) {
  const before = await db.exitPass.findUnique({ where: { id } });
  if (!before) throw new Error("Exit pass not found");
  const updated = await db.exitPass.update({
    where: { id },
    data: { status: "RETURNED", actualReturnTime },
  });
  await recordAudit({
    action: "exit_pass.returned",
    entity: "ExitPass",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function exitPassesForStudent(studentId: string) {
  return db.exitPass.findMany({
    where: { studentId },
    orderBy: { date: "desc" },
    include: { approver: { select: { firstName: true, lastName: true } } },
    take: 30,
  });
}
