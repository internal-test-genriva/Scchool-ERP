import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const experienceSchema = z
  .object({
    staffId: z.string().min(1),
    organization: z.string().trim().min(1).max(200),
    designation: z.string().trim().min(1).max(120),
    location: z.string().trim().max(120).optional().or(z.literal("")).transform((v) => (v ? v : null)),
    fromDate: z.coerce.date(),
    toDate: z
      .union([z.string().min(1), z.literal("")])
      .transform((v) => (v ? new Date(v) : null))
      .nullable()
      .optional(),
    isCurrent: z.coerce.boolean().default(false),
    responsibilities: z.string().trim().max(2000).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  })
  .refine((v) => v.isCurrent || (v.toDate && v.toDate >= v.fromDate), {
    message: "End date must be on or after start date (or mark as current)",
    path: ["toDate"],
  });

export type ExperienceInput = z.infer<typeof experienceSchema>;

export async function listExperiences(staffId: string) {
  return db.experience.findMany({
    where: { staffId },
    orderBy: { fromDate: "desc" },
  });
}

export async function createExperience(input: ExperienceInput) {
  const data = {
    ...input,
    toDate: input.isCurrent ? null : input.toDate,
  };
  const created = await db.experience.create({ data });
  await recordAudit({
    action: "experience.create",
    entity: "Experience",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateExperience(id: string, input: ExperienceInput) {
  const before = await db.experience.findUnique({ where: { id } });
  if (!before) throw new Error("Experience not found");
  const data = {
    ...input,
    toDate: input.isCurrent ? null : input.toDate,
  };
  const updated = await db.experience.update({ where: { id }, data });
  await recordAudit({
    action: "experience.update",
    entity: "Experience",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteExperience(id: string) {
  const before = await db.experience.findUnique({ where: { id } });
  if (!before) throw new Error("Experience not found");
  await db.experience.delete({ where: { id } });
  await recordAudit({
    action: "experience.delete",
    entity: "Experience",
    entityId: id,
    before,
  });
}
