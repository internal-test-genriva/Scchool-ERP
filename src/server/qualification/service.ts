import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const qualificationSchema = z.object({
  staffId: z.string().min(1),
  degree: z.string().trim().min(1).max(80),
  specialization: z.string().trim().max(120).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  institution: z.string().trim().max(200).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  board: z.string().trim().max(120).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  yearOfPassing: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
  percentage: z.coerce.number().min(0).max(100).optional().nullable(),
  documentUrl: z.string().url().optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type QualificationInput = z.infer<typeof qualificationSchema>;

export async function listQualifications(staffId: string) {
  return db.educationalQualification.findMany({
    where: { staffId },
    orderBy: [{ yearOfPassing: "desc" }, { createdAt: "desc" }],
  });
}

export async function createQualification(input: QualificationInput) {
  const created = await db.educationalQualification.create({ data: input });
  await recordAudit({
    action: "qualification.create",
    entity: "EducationalQualification",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateQualification(id: string, input: QualificationInput) {
  const before = await db.educationalQualification.findUnique({ where: { id } });
  if (!before) throw new Error("Qualification not found");
  const updated = await db.educationalQualification.update({ where: { id }, data: input });
  await recordAudit({
    action: "qualification.update",
    entity: "EducationalQualification",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteQualification(id: string) {
  const before = await db.educationalQualification.findUnique({ where: { id } });
  if (!before) throw new Error("Qualification not found");
  await db.educationalQualification.delete({ where: { id } });
  await recordAudit({
    action: "qualification.delete",
    entity: "EducationalQualification",
    entityId: id,
    before,
  });
}
