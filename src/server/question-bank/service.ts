import { z } from "zod";
import type { Prisma, QuestionDifficulty, QuestionType } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const questionTypes = [
  "MCQ", "TRUE_FALSE", "SHORT_ANSWER", "LONG_ANSWER", "FILL_BLANK", "MATCH_FOLLOWING",
] as const;
export const questionDifficulties = ["EASY", "MEDIUM", "HARD"] as const;

export const questionSchema = z.object({
  classId: z.string().optional().nullable(),
  subjectId: z.string().optional().nullable(),
  chapter: z.string().max(160).optional().nullable(),
  type: z.enum(questionTypes).default("MCQ"),
  difficulty: z.enum(questionDifficulties).default("MEDIUM"),
  text: z.string().min(2).max(8000),
  marks: z.coerce.number().int().min(1).max(100).default(1),
  choicesJson: z.string().max(4000).optional().nullable(),
  correctAnswer: z.string().max(2000).optional().nullable(),
  explanation: z.string().max(4000).optional().nullable(),
  modelAnswer: z.string().max(8000).optional().nullable(),
  tags: z.string().max(200).optional().nullable(),
});

export type QuestionInput = z.infer<typeof questionSchema>;

export async function listQuestions(params: {
  q?: string;
  classId?: string;
  subjectId?: string;
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
} = {}) {
  const where: Prisma.QuestionWhereInput = {};
  if (params.classId) where.classId = params.classId;
  if (params.subjectId) where.subjectId = params.subjectId;
  if (params.type) where.type = params.type;
  if (params.difficulty) where.difficulty = params.difficulty;
  if (params.q) {
    where.OR = [
      { text: { contains: params.q, mode: "insensitive" } },
      { tags: { contains: params.q, mode: "insensitive" } },
      { chapter: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.question.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 300,
  });
}

export async function createQuestion(input: QuestionInput) {
  const created = await db.question.create({
    data: {
      classId: input.classId ?? null,
      subjectId: input.subjectId ?? null,
      chapter: input.chapter ?? null,
      type: input.type as QuestionType,
      difficulty: input.difficulty as QuestionDifficulty,
      text: input.text.trim(),
      marks: input.marks,
      choicesJson: input.choicesJson ?? null,
      correctAnswer: input.correctAnswer ?? null,
      explanation: input.explanation ?? null,
      modelAnswer: input.modelAnswer ?? null,
      tags: input.tags ?? null,
    },
  });
  await recordAudit({
    action: "question.create",
    entity: "Question",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateQuestion(id: string, input: QuestionInput) {
  const before = await db.question.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.question.update({
    where: { id },
    data: {
      classId: input.classId ?? null,
      subjectId: input.subjectId ?? null,
      chapter: input.chapter ?? null,
      type: input.type as QuestionType,
      difficulty: input.difficulty as QuestionDifficulty,
      text: input.text.trim(),
      marks: input.marks,
      choicesJson: input.choicesJson ?? null,
      correctAnswer: input.correctAnswer ?? null,
      explanation: input.explanation ?? null,
      modelAnswer: input.modelAnswer ?? null,
      tags: input.tags ?? null,
    },
  });
  await recordAudit({
    action: "question.update",
    entity: "Question",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteQuestion(id: string) {
  const before = await db.question.findUnique({ where: { id } });
  if (!before) return;
  await db.question.delete({ where: { id } });
  await recordAudit({
    action: "question.delete",
    entity: "Question",
    entityId: id,
    before,
  });
}

export async function questionStats() {
  const [total, mcq, easy, medium, hard] = await Promise.all([
    db.question.count(),
    db.question.count({ where: { type: "MCQ" } }),
    db.question.count({ where: { difficulty: "EASY" } }),
    db.question.count({ where: { difficulty: "MEDIUM" } }),
    db.question.count({ where: { difficulty: "HARD" } }),
  ]);
  return { total, mcq, easy, medium, hard };
}
