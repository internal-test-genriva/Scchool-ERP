import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const typeOfExamSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(20),
  description: z.string().max(500).optional().nullable(),
  weightage: z.coerce.number().min(0).max(10).default(1),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(100),
  active: z.boolean().default(true),
});
export type TypeOfExamInput = z.infer<typeof typeOfExamSchema>;

export async function listTypeOfExam(params: { q?: string; active?: boolean } = {}) {
  return db.typeOfExam.findMany({
    where: {
      ...(params.active !== undefined ? { active: params.active } : {}),
      ...(params.q
        ? {
            OR: [
              { name: { contains: params.q, mode: "insensitive" } },
              { code: { contains: params.q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { activities: true } } },
  });
}

export async function createTypeOfExam(input: TypeOfExamInput) {
  const created = await db.typeOfExam.create({
    data: {
      ...input,
      description: input.description ?? null,
    },
  });
  await recordAudit({ action: "type-of-exam.create", entity: "TypeOfExam", entityId: created.id, after: created });
  return created;
}

export async function updateTypeOfExam(id: string, input: TypeOfExamInput) {
  const before = await db.typeOfExam.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.typeOfExam.update({
    where: { id },
    data: { ...input, description: input.description ?? null },
  });
  await recordAudit({ action: "type-of-exam.update", entity: "TypeOfExam", entityId: id, before, after: updated });
  return updated;
}

export async function deleteTypeOfExam(id: string) {
  const before = await db.typeOfExam.findUnique({ where: { id } });
  if (!before) return;
  await db.typeOfExam.delete({ where: { id } });
  await recordAudit({ action: "type-of-exam.delete", entity: "TypeOfExam", entityId: id, before });
}

export async function typeOfExamStats() {
  const [total, active, withActivities] = await Promise.all([
    db.typeOfExam.count(),
    db.typeOfExam.count({ where: { active: true } }),
    db.typeOfExam.count({ where: { activities: { some: {} } } }),
  ]);
  return { total, active, inactive: total - active, withActivities };
}
