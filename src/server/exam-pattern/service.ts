import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const examPatternSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(20),
  description: z.string().max(500).optional().nullable(),
  theoryMarks: z.coerce.number().int().min(0).max(1000).default(80),
  practicalMarks: z.coerce.number().int().min(0).max(1000).default(0),
  internalMarks: z.coerce.number().int().min(0).max(1000).default(20),
  totalMarks: z.coerce.number().int().min(1).max(1000).default(100),
  passMarks: z.coerce.number().int().min(0).max(1000).default(33),
  componentsJson: z.string().max(4000).optional().nullable(),
});
export type ExamPatternInput = z.infer<typeof examPatternSchema>;

export async function listExamPatterns(params: { q?: string } = {}) {
  return db.examPattern.findMany({
    where: params.q
      ? {
          OR: [
            { name: { contains: params.q, mode: "insensitive" } },
            { code: { contains: params.q, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { name: "asc" },
    include: { _count: { select: { activities: true } } },
  });
}

export async function createExamPattern(input: ExamPatternInput) {
  const created = await db.examPattern.create({
    data: { ...input, description: input.description ?? null, componentsJson: input.componentsJson ?? null },
  });
  await recordAudit({ action: "exam-pattern.create", entity: "ExamPattern", entityId: created.id, after: created });
  return created;
}

export async function updateExamPattern(id: string, input: ExamPatternInput) {
  const before = await db.examPattern.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.examPattern.update({
    where: { id },
    data: { ...input, description: input.description ?? null, componentsJson: input.componentsJson ?? null },
  });
  await recordAudit({ action: "exam-pattern.update", entity: "ExamPattern", entityId: id, before, after: updated });
  return updated;
}

export async function deleteExamPattern(id: string) {
  const before = await db.examPattern.findUnique({ where: { id } });
  if (!before) return;
  await db.examPattern.delete({ where: { id } });
  await recordAudit({ action: "exam-pattern.delete", entity: "ExamPattern", entityId: id, before });
}

export async function examPatternStats() {
  const [total, inUse] = await Promise.all([
    db.examPattern.count(),
    db.examPattern.count({ where: { activities: { some: {} } } }),
  ]);
  return { total, inUse, unused: total - inUse };
}
