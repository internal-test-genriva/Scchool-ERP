import { z } from "zod";
import type { Prisma, TestKind, TestStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const testStatuses = ["DRAFT", "SCHEDULED", "PUBLISHED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export const testKinds = [
  "PRACTICE", "CLASS_TEST", "UNIT_TEST", "ASSIGNMENT", "TERM_EXAM", "FINAL_EXAM", "OLYMPIAD",
] as const;

export const testSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional().nullable(),
  instructions: z.string().max(4000).optional().nullable(),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  subjectId: z.string().optional().nullable(),
  kind: z.enum(testKinds).default("CLASS_TEST"),
  durationMin: z.coerce.number().int().min(5).max(720).default(60),
  passMarks: z.coerce.number().int().min(0).max(1000).default(0),
  scheduledAt: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  endsAt: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  status: z.enum(testStatuses).default("DRAFT"),
  randomizeOrder: z.boolean().default(false),
  showResults: z.boolean().default(true),
  attemptLimit: z.coerce.number().int().min(1).max(20).default(1),
});

export type TestInput = z.infer<typeof testSchema>;

export async function listTests(params: {
  q?: string;
  status?: TestStatus;
  kind?: TestKind;
  classId?: string;
  sectionId?: string;
} = {}) {
  const where: Prisma.TestWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.kind) where.kind = params.kind;
  if (params.classId) where.classId = params.classId;
  if (params.sectionId) where.sectionId = params.sectionId;
  if (params.q) where.title = { contains: params.q, mode: "insensitive" };
  return db.test.findMany({
    where,
    include: { _count: { select: { questions: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function getTest(id: string) {
  return db.test.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { sortOrder: "asc" },
        include: { question: true },
      },
    },
  });
}

async function recomputeTotalMarks(testId: string) {
  const sum = await db.testQuestion.aggregate({
    where: { testId },
    _sum: { marks: true },
  });
  await db.test.update({
    where: { id: testId },
    data: { totalMarks: sum._sum.marks ?? 0 },
  });
}

export async function createTest(input: TestInput) {
  const created = await db.test.create({
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      instructions: input.instructions ?? null,
      classId: input.classId ?? null,
      sectionId: input.sectionId ?? null,
      subjectId: input.subjectId ?? null,
      kind: input.kind as TestKind,
      durationMin: input.durationMin,
      passMarks: input.passMarks,
      scheduledAt: input.scheduledAt ?? null,
      endsAt: input.endsAt ?? null,
      status: input.status as TestStatus,
      randomizeOrder: input.randomizeOrder,
      showResults: input.showResults,
      attemptLimit: input.attemptLimit,
    },
  });
  await recordAudit({
    action: "test.create",
    entity: "Test",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateTest(id: string, input: TestInput) {
  const before = await db.test.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.test.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      instructions: input.instructions ?? null,
      classId: input.classId ?? null,
      sectionId: input.sectionId ?? null,
      subjectId: input.subjectId ?? null,
      kind: input.kind as TestKind,
      durationMin: input.durationMin,
      passMarks: input.passMarks,
      scheduledAt: input.scheduledAt ?? null,
      endsAt: input.endsAt ?? null,
      status: input.status as TestStatus,
      randomizeOrder: input.randomizeOrder,
      showResults: input.showResults,
      attemptLimit: input.attemptLimit,
    },
  });
  await recordAudit({
    action: "test.update",
    entity: "Test",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteTest(id: string) {
  const before = await db.test.findUnique({ where: { id } });
  if (!before) return;
  await db.test.delete({ where: { id } });
  await recordAudit({
    action: "test.delete",
    entity: "Test",
    entityId: id,
    before,
  });
}

// ─── Test questions ─────────────────────────────────────────────────────

export async function addQuestionsToTest(testId: string, questionIds: string[]) {
  if (questionIds.length === 0) return { added: 0 };
  const existing = await db.testQuestion.findMany({
    where: { testId, questionId: { in: questionIds } },
    select: { questionId: true },
  });
  const have = new Set(existing.map((e) => e.questionId));
  const toAdd = questionIds.filter((q) => !have.has(q));
  if (toAdd.length === 0) return { added: 0 };

  // pull each question's default marks
  const qs = await db.question.findMany({
    where: { id: { in: toAdd } },
    select: { id: true, marks: true },
  });
  const marksMap = new Map(qs.map((q) => [q.id, q.marks]));

  await db.testQuestion.createMany({
    data: toAdd.map((qid, i) => ({
      testId,
      questionId: qid,
      marks: marksMap.get(qid) ?? 1,
      sortOrder: (have.size + i + 1) * 10,
    })),
    skipDuplicates: true,
  });
  await recomputeTotalMarks(testId);
  await recordAudit({
    action: "test.questions.add",
    entity: "Test",
    entityId: testId,
    after: { added: toAdd.length },
  });
  return { added: toAdd.length };
}

export async function removeQuestionFromTest(testId: string, questionId: string) {
  await db.testQuestion.deleteMany({ where: { testId, questionId } });
  await recomputeTotalMarks(testId);
  await recordAudit({
    action: "test.questions.remove",
    entity: "Test",
    entityId: testId,
    after: { questionId },
  });
}

export async function updateTestQuestionMarks(testId: string, questionId: string, marks: number) {
  await db.testQuestion.updateMany({
    where: { testId, questionId },
    data: { marks },
  });
  await recomputeTotalMarks(testId);
}

export async function testStats() {
  const [total, drafts, published, completed] = await Promise.all([
    db.test.count(),
    db.test.count({ where: { status: "DRAFT" } }),
    db.test.count({ where: { status: "PUBLISHED" } }),
    db.test.count({ where: { status: "COMPLETED" } }),
  ]);
  const upcoming = await db.test.count({
    where: {
      scheduledAt: { gte: new Date(), lte: new Date(Date.now() + 7 * 86400_000) },
      status: { in: ["SCHEDULED", "PUBLISHED"] },
    },
  });
  return { total, drafts, published, completed, upcoming };
}
