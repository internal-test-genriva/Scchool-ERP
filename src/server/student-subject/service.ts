import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const studentSubjectCreateSchema = z.object({
  studentId: z.string().min(1),
  subjectId: z.string().min(1),
  academicYearId: z.string().min(1).optional().nullable(),
  isElective: z.boolean().default(true),
  isOptional: z.boolean().default(false),
  notes: z.string().max(500).optional().nullable(),
});

export type StudentSubjectCreateInput = z.infer<typeof studentSubjectCreateSchema>;

export async function listForStudent(studentId: string) {
  return db.studentSubject.findMany({
    where: { studentId },
    include: { subject: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function listForSubject(subjectId: string) {
  return db.studentSubject.findMany({
    where: { subjectId },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          admissionNo: true,
          rollNo: true,
          photoUrl: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function listAllWithCounts() {
  const grouped = await db.studentSubject.groupBy({
    by: ["subjectId"],
    _count: { _all: true },
  });
  const subjects = await db.subject.findMany({
    orderBy: { name: "asc" },
  });
  const map = new Map(grouped.map((g) => [g.subjectId, g._count._all]));
  return subjects.map((s) => ({
    ...s,
    optedCount: map.get(s.id) ?? 0,
  }));
}

export async function addStudentSubject(input: StudentSubjectCreateInput) {
  const created = await db.studentSubject.create({
    data: {
      studentId: input.studentId,
      subjectId: input.subjectId,
      academicYearId: input.academicYearId ?? null,
      isElective: input.isElective,
      isOptional: input.isOptional,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "student_subject.add",
    entity: "StudentSubject",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function removeStudentSubject(id: string) {
  const before = await db.studentSubject.findUnique({ where: { id } });
  if (!before) return;
  await db.studentSubject.delete({ where: { id } });
  await recordAudit({
    action: "student_subject.remove",
    entity: "StudentSubject",
    entityId: id,
    before,
  });
}

export async function bulkAssign(subjectId: string, studentIds: string[]) {
  if (studentIds.length === 0) return { added: 0 };
  const existing = await db.studentSubject.findMany({
    where: { subjectId, studentId: { in: studentIds } },
    select: { studentId: true },
  });
  const have = new Set(existing.map((e) => e.studentId));
  const toAdd = studentIds.filter((id) => !have.has(id));
  if (toAdd.length === 0) return { added: 0 };

  await db.studentSubject.createMany({
    data: toAdd.map((studentId) => ({
      studentId,
      subjectId,
      isElective: true,
      isOptional: false,
    })),
    skipDuplicates: true,
  });

  await recordAudit({
    action: "student_subject.bulk_assign",
    entity: "StudentSubject",
    after: { subjectId, added: toAdd.length },
  });
  return { added: toAdd.length };
}
