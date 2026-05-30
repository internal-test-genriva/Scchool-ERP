import { cache } from "react";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { z } from "zod";

export const academicYearSchema = z
  .object({
    name: z.string().min(3, "Name is required").max(20),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((v) => v.endDate > v.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

export type AcademicYearInput = z.infer<typeof academicYearSchema>;

export async function listAcademicYears() {
  return db.academicYear.findMany({
    orderBy: { startDate: "desc" },
  });
}

/**
 * Deduped per request via React.cache — Shell, dashboard, student list,
 * staff list all share one roundtrip.
 */
export const getActiveAcademicYear = cache(async () => {
  return db.academicYear.findFirst({ where: { isActive: true } });
});

export async function getAcademicYear(id: string) {
  return db.academicYear.findUnique({ where: { id } });
}

export async function createAcademicYear(input: AcademicYearInput) {
  const created = await db.academicYear.create({
    data: {
      name: input.name.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
    },
  });
  await recordAudit({
    action: "academic_year.create",
    entity: "AcademicYear",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateAcademicYear(id: string, input: AcademicYearInput) {
  const before = await db.academicYear.findUnique({ where: { id } });
  if (!before) throw new Error("Academic year not found");

  const updated = await db.academicYear.update({
    where: { id },
    data: {
      name: input.name.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
    },
  });
  await recordAudit({
    action: "academic_year.update",
    entity: "AcademicYear",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function setActiveAcademicYear(id: string) {
  const target = await db.academicYear.findUnique({ where: { id } });
  if (!target) throw new Error("Academic year not found");

  await db.$transaction([
    db.academicYear.updateMany({
      where: { isActive: true, NOT: { id } },
      data: { isActive: false },
    }),
    db.academicYear.update({
      where: { id },
      data: { isActive: true },
    }),
  ]);

  await recordAudit({
    action: "academic_year.set_active",
    entity: "AcademicYear",
    entityId: id,
    after: { id, name: target.name },
  });
}

export async function deleteAcademicYear(id: string) {
  const year = await db.academicYear.findUnique({
    where: { id },
    include: {
      _count: {
        select: { sections: true, invoices: true, enrollments: true },
      },
    },
  });
  if (!year) throw new Error("Academic year not found");
  if (year.isActive) throw new Error("Cannot delete the active academic year");

  const totalRefs =
    year._count.sections +
    year._count.invoices +
    year._count.enrollments;

  if (totalRefs > 0) {
    throw new Error(
      "This year has sections, fees, or enrollments. Move or remove them first.",
    );
  }

  await db.academicYear.delete({ where: { id } });
  await recordAudit({
    action: "academic_year.delete",
    entity: "AcademicYear",
    entityId: id,
    before: year,
  });
}
