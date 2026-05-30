import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { cached } from "@/lib/cache";

export const subjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  code: z
    .string()
    .trim()
    .min(1, "Code is required")
    .max(16)
    .regex(/^[A-Z0-9_-]+$/, "Use uppercase letters, numbers, '-' or '_'"),
});

export type SubjectInput = z.infer<typeof subjectSchema>;

async function _listSubjectsWithCountsImpl() {
  const rows = await db.subject.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { classSubjects: true, staffSubjects: true, periods: true },
      },
    },
  });
  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    code: s.code,
    classCount: s._count.classSubjects,
    staffCount: s._count.staffSubjects,
    periodCount: s._count.periods,
  }));
}

// Subjects change very rarely — perfect cache candidate.
export const listSubjectsWithCounts = cached(
  ["subjects:list-with-counts"],
  ["subjects:list", "subjects"],
  _listSubjectsWithCountsImpl,
);

export async function createSubject(input: SubjectInput) {
  // Check unique code
  const exists = await db.subject.findUnique({ where: { code: input.code } });
  if (exists) throw new Error(`Code "${input.code}" is already in use`);

  const created = await db.subject.create({
    data: { name: input.name, code: input.code },
  });
  await recordAudit({
    action: "subject.create",
    entity: "Subject",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateSubject(id: string, input: SubjectInput) {
  const before = await db.subject.findUnique({ where: { id } });
  if (!before) throw new Error("Subject not found");

  if (input.code !== before.code) {
    const taken = await db.subject.findUnique({ where: { code: input.code } });
    if (taken) throw new Error(`Code "${input.code}" is already in use`);
  }

  const updated = await db.subject.update({
    where: { id },
    data: { name: input.name, code: input.code },
  });
  await recordAudit({
    action: "subject.update",
    entity: "Subject",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteSubject(id: string) {
  const subject = await db.subject.findUnique({
    where: { id },
    include: {
      _count: {
        select: { classSubjects: true, staffSubjects: true, periods: true },
      },
    },
  });
  if (!subject) throw new Error("Subject not found");

  const total =
    subject._count.classSubjects +
    subject._count.staffSubjects +
    subject._count.periods;

  if (total > 0) {
    throw new Error(
      "Subject is in use (classes, staff, or periods). Unlink first.",
    );
  }

  await db.subject.delete({ where: { id } });
  await recordAudit({
    action: "subject.delete",
    entity: "Subject",
    entityId: id,
    before: subject,
  });
}
