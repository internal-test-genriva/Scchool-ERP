import { z } from "zod";
import type { TransferKind } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getActiveAcademicYear } from "@/server/academic-year/service";

export const transferKinds = ["SECTION_CHANGE", "CLASS_CHANGE", "YEAR_PROMOTION", "EXTERNAL_TRANSFER"] as const;

export const transferCreateSchema = z.object({
  studentId: z.string().min(1),
  kind: z.enum(transferKinds),
  toSectionId: z.string().optional().nullable(),
  effectiveDate: z.string().min(1),
  reason: z.string().max(500).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  approvedBy: z.string().max(80).optional().nullable(),
});

export type TransferCreateInput = z.infer<typeof transferCreateSchema>;

export async function listTransfers(params: { studentId?: string; from?: Date; to?: Date } = {}) {
  return db.studentTransfer.findMany({
    where: {
      ...(params.studentId ? { studentId: params.studentId } : {}),
      ...(params.from && params.to ? { effectiveDate: { gte: params.from, lte: params.to } } : {}),
    },
    include: {
      student: { select: { id: true, firstName: true, lastName: true, admissionNo: true } },
      fromSection: { include: { class: true } },
      toSection: { include: { class: true } },
    },
    orderBy: { effectiveDate: "desc" },
    take: 200,
  });
}

export async function listTransfersForStudent(studentId: string) {
  return db.studentTransfer.findMany({
    where: { studentId },
    include: {
      fromSection: { include: { class: true } },
      toSection: { include: { class: true } },
    },
    orderBy: { effectiveDate: "desc" },
  });
}

export async function createTransfer(input: TransferCreateInput) {
  const activeYear = await getActiveAcademicYear();

  // Determine current section by reading active enrollment
  const enrollment = activeYear
    ? await db.studentEnrollment.findFirst({
        where: { studentId: input.studentId, academicYearId: activeYear.id },
        include: { section: { include: { class: true } } },
      })
    : null;

  const fromSectionId = enrollment?.sectionId ?? null;
  const fromClass = enrollment ? `${enrollment.section.class.name} · ${enrollment.section.name}` : null;

  let toClass: string | null = null;
  if (input.toSectionId) {
    const ts = await db.section.findUnique({
      where: { id: input.toSectionId },
      include: { class: true },
    });
    toClass = ts ? `${ts.class.name} · ${ts.name}` : null;
  }

  const effectiveDate = new Date(`${input.effectiveDate}T00:00:00.000Z`);

  const result = await db.$transaction(async (tx) => {
    const created = await tx.studentTransfer.create({
      data: {
        studentId: input.studentId,
        kind: input.kind as TransferKind,
        fromSectionId,
        toSectionId: input.toSectionId ?? null,
        fromClass,
        toClass,
        effectiveDate,
        reason: input.reason ?? null,
        notes: input.notes ?? null,
        approvedBy: input.approvedBy ?? null,
      },
    });

    // For section/class changes, move the active enrollment.
    if (
      activeYear &&
      input.toSectionId &&
      (input.kind === "SECTION_CHANGE" || input.kind === "CLASS_CHANGE")
    ) {
      if (enrollment) {
        await tx.studentEnrollment.update({
          where: { id: enrollment.id },
          data: { sectionId: input.toSectionId },
        });
      } else {
        await tx.studentEnrollment.create({
          data: {
            studentId: input.studentId,
            academicYearId: activeYear.id,
            sectionId: input.toSectionId,
          },
        });
      }
    }

    // External transfer = soft-delete + mark separation reason
    if (input.kind === "EXTERNAL_TRANSFER") {
      await tx.student.update({
        where: { id: input.studentId },
        data: {
          deletedAt: new Date(),
          status: "INACTIVE",
          separationReason: "TRANSFER",
          separationDate: effectiveDate,
          separationNotes: input.notes ?? null,
        },
      });
    }

    return created;
  });

  await recordAudit({
    action: "student_transfer.create",
    entity: "StudentTransfer",
    entityId: result.id,
    after: result,
  });

  return result;
}
