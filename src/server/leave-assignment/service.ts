import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const assignmentSchema = z.object({
  staffId: z.string().min(1),
  leaveTypeId: z.string().min(1),
  year: z.coerce.number().int().min(2000).max(2100),
  allocated: z.coerce.number().min(0).max(365),
  carryForwardFromPrevious: z.coerce.number().min(0).max(365).default(0),
  notes: z.string().max(300).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export const bulkAssignmentSchema = z.object({
  leaveTypeId: z.string().min(1),
  year: z.coerce.number().int().min(2000).max(2100),
  allocated: z.coerce.number().min(0).max(365),
  scope: z.enum(["ALL", "DEPARTMENT", "DESIGNATION"]),
  // For DEPARTMENT scope
  departmentId: z.string().optional().nullable(),
  // For DESIGNATION scope
  designation: z.string().optional().nullable(),
});

export type AssignmentInput = z.infer<typeof assignmentSchema>;
export type BulkAssignmentInput = z.infer<typeof bulkAssignmentSchema>;

export async function listAssignments(params: {
  year?: number;
  staffId?: string;
  leaveTypeId?: string;
}) {
  return db.leaveAssignment.findMany({
    where: {
      year: params.year,
      staffId: params.staffId,
      leaveTypeId: params.leaveTypeId,
    },
    orderBy: [{ year: "desc" }, { staff: { firstName: "asc" } }],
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
      leaveType: { select: { id: true, name: true, code: true, color: true } },
    },
  });
}

export async function assignSingle(input: AssignmentInput) {
  const before = await db.leaveAssignment.findUnique({
    where: {
      staffId_leaveTypeId_year: {
        staffId: input.staffId,
        leaveTypeId: input.leaveTypeId,
        year: input.year,
      },
    },
  });

  const data = {
    staffId: input.staffId,
    leaveTypeId: input.leaveTypeId,
    year: input.year,
    allocated: input.allocated,
    carryForwardFromPrevious: input.carryForwardFromPrevious,
    notes: input.notes,
  };

  const result = await db.$transaction(async (tx) => {
    const upserted = await tx.leaveAssignment.upsert({
      where: {
        staffId_leaveTypeId_year: {
          staffId: input.staffId,
          leaveTypeId: input.leaveTypeId,
          year: input.year,
        },
      },
      update: data,
      create: data,
    });

    // Reset ledger ASSIGN/CARRY_FORWARD rows for this year/type so balance
    // recomputes cleanly. Leaves taken stay.
    await tx.leaveLedger.deleteMany({
      where: {
        staffId: input.staffId,
        leaveTypeId: input.leaveTypeId,
        year: input.year,
        reason: { in: ["ASSIGN", "CARRY_FORWARD"] },
      },
    });
    if (input.allocated > 0) {
      await tx.leaveLedger.create({
        data: {
          staffId: input.staffId,
          leaveTypeId: input.leaveTypeId,
          year: input.year,
          change: input.allocated,
          reason: "ASSIGN",
          referenceId: upserted.id,
        },
      });
    }
    if (input.carryForwardFromPrevious > 0) {
      await tx.leaveLedger.create({
        data: {
          staffId: input.staffId,
          leaveTypeId: input.leaveTypeId,
          year: input.year,
          change: input.carryForwardFromPrevious,
          reason: "CARRY_FORWARD",
          referenceId: upserted.id,
        },
      });
    }

    return upserted;
  });

  await recordAudit({
    action: before ? "leave_assignment.update" : "leave_assignment.create",
    entity: "LeaveAssignment",
    entityId: result.id,
    before: before ?? undefined,
    after: result,
  });

  return result;
}

export async function bulkAssign(input: BulkAssignmentInput) {
  // Find target staff
  const where: { deletedAt: null; status?: "ACTIVE"; departmentId?: string; designation?: string } = {
    deletedAt: null,
    status: "ACTIVE",
  };
  if (input.scope === "DEPARTMENT" && input.departmentId) {
    where.departmentId = input.departmentId;
  }
  if (input.scope === "DESIGNATION" && input.designation) {
    where.designation = input.designation;
  }

  const targets = await db.staff.findMany({
    where,
    select: { id: true },
  });

  if (targets.length === 0) {
    throw new Error("No staff matched the scope");
  }

  let count = 0;
  for (const t of targets) {
    await assignSingle({
      staffId: t.id,
      leaveTypeId: input.leaveTypeId,
      year: input.year,
      allocated: input.allocated,
      carryForwardFromPrevious: 0,
      notes: null,
    });
    count++;
  }

  await recordAudit({
    action: "leave_assignment.bulk",
    entity: "LeaveAssignment",
    after: {
      leaveTypeId: input.leaveTypeId,
      year: input.year,
      allocated: input.allocated,
      scope: input.scope,
      count,
    },
  });

  return { count };
}

export async function deleteAssignment(id: string) {
  const before = await db.leaveAssignment.findUnique({ where: { id } });
  if (!before) throw new Error("Assignment not found");

  await db.$transaction([
    db.leaveLedger.deleteMany({
      where: {
        staffId: before.staffId,
        leaveTypeId: before.leaveTypeId,
        year: before.year,
        reason: { in: ["ASSIGN", "CARRY_FORWARD"] },
      },
    }),
    db.leaveAssignment.delete({ where: { id } }),
  ]);

  await recordAudit({
    action: "leave_assignment.delete",
    entity: "LeaveAssignment",
    entityId: id,
    before,
  });
}
