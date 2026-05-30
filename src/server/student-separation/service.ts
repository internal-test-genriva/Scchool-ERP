import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const separationReasons = ["TC", "DROPOUT", "TRANSFER", "GRADUATED", "OTHER"] as const;

export const separationSchema = z.object({
  studentId: z.string().min(1),
  separationReason: z.enum(separationReasons),
  separationDate: z.string().min(1),
  separationNotes: z.string().max(1000).optional().nullable(),
  destinationSchool: z.string().max(200).optional().nullable(),
  tcIssued: z.boolean().default(false),
  feesCleared: z.boolean().default(false),
});

export type SeparationInput = z.infer<typeof separationSchema>;

export async function listLeftStudents(q?: string) {
  return db.student.findMany({
    where: {
      OR: [
        { deletedAt: { not: null } },
        { status: "ALUMNI" },
        { separationDate: { not: null } },
      ],
      ...(q
        ? {
            AND: {
              OR: [
                { firstName: { contains: q, mode: "insensitive" } },
                { lastName: { contains: q, mode: "insensitive" } },
                { admissionNo: { contains: q, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    },
    select: {
      id: true,
      admissionNo: true,
      firstName: true,
      lastName: true,
      photoUrl: true,
      separationReason: true,
      separationDate: true,
      separationNotes: true,
      destinationSchool: true,
      tcIssued: true,
      feesCleared: true,
      deletedAt: true,
      status: true,
      enrollments: {
        include: { section: { include: { class: true } } },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { separationDate: "desc" },
    take: 200,
  });
}

export async function separateStudent(input: SeparationInput) {
  const before = await db.student.findUnique({ where: { id: input.studentId } });
  if (!before) throw new Error("Student not found");

  const sepDate = new Date(`${input.separationDate}T00:00:00.000Z`);

  const updated = await db.$transaction(async (tx) => {
    const next = await tx.student.update({
      where: { id: input.studentId },
      data: {
        separationReason: input.separationReason,
        separationDate: sepDate,
        separationNotes: input.separationNotes ?? null,
        destinationSchool: input.destinationSchool ?? null,
        tcIssued: input.tcIssued,
        feesCleared: input.feesCleared,
        status: input.separationReason === "GRADUATED" ? "ALUMNI" : "INACTIVE",
        deletedAt: input.separationReason === "GRADUATED" ? null : new Date(),
      },
    });
    if (before.userId) {
      await tx.user.update({
        where: { id: before.userId },
        data: { status: "INACTIVE" },
      });
    }
    return next;
  });

  await recordAudit({
    action: "student.separate",
    entity: "Student",
    entityId: input.studentId,
    before,
    after: updated,
  });
  return updated;
}

export async function reinstateStudent(id: string) {
  const before = await db.student.findUnique({ where: { id } });
  if (!before) throw new Error("Student not found");
  const updated = await db.$transaction(async (tx) => {
    const next = await tx.student.update({
      where: { id },
      data: {
        deletedAt: null,
        status: "ACTIVE",
        separationReason: null,
        separationDate: null,
        separationNotes: null,
        destinationSchool: null,
        tcIssued: false,
        feesCleared: false,
      },
    });
    if (before.userId) {
      await tx.user.update({ where: { id: before.userId }, data: { status: "ACTIVE" } });
    }
    return next;
  });
  await recordAudit({
    action: "student.reinstate",
    entity: "Student",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function separationStats() {
  const [total, withTc, pendingClearance] = await Promise.all([
    db.student.count({ where: { separationDate: { not: null } } }),
    db.student.count({ where: { tcIssued: true } }),
    db.student.count({ where: { separationDate: { not: null }, feesCleared: false } }),
  ]);
  return { total, withTc, pendingClearance };
}
