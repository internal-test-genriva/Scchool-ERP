import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const gradeRowSchema = z.object({
  grade: z.string().trim().min(1).max(8),
  minPercent: z.coerce.number().min(0).max(100),
  maxPercent: z.coerce.number().min(0).max(100),
  gpa: z.coerce.number().min(0).max(10),
  remarks: z.string().max(120).optional().nullable(),
});

export const resultConfigSchema = z.object({
  name: z.string().trim().min(1).max(120),
  classId: z.string().optional().nullable(),
  academicYearId: z.string().optional().nullable(),
  gradesJson: z.string().min(2),
  passingPercent: z.coerce.number().int().min(0).max(100).default(33),
  showInternal: z.boolean().default(true),
  showRank: z.boolean().default(true),
  showGPA: z.boolean().default(false),
  reportTemplate: z.string().min(1).max(40).default("STANDARD"),
});
export type ResultConfigInput = z.infer<typeof resultConfigSchema>;

export const reportTemplates = ["STANDARD", "CBSE", "ICSE", "STATE", "CUSTOM"] as const;

export async function listResultConfigs() {
  return db.resultConfiguration.findMany({
    orderBy: { name: "asc" },
  });
}

export async function getResultConfig(id: string) {
  return db.resultConfiguration.findUnique({ where: { id } });
}

export async function createResultConfig(input: ResultConfigInput) {
  const created = await db.resultConfiguration.create({
    data: { ...input, classId: input.classId || null, academicYearId: input.academicYearId || null },
  });
  await recordAudit({ action: "result-config.create", entity: "ResultConfiguration", entityId: created.id, after: created });
  return created;
}

export async function updateResultConfig(id: string, input: ResultConfigInput) {
  const before = await db.resultConfiguration.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.resultConfiguration.update({
    where: { id },
    data: { ...input, classId: input.classId || null, academicYearId: input.academicYearId || null },
  });
  await recordAudit({ action: "result-config.update", entity: "ResultConfiguration", entityId: id, before, after: updated });
  return updated;
}

export async function deleteResultConfig(id: string) {
  const before = await db.resultConfiguration.findUnique({ where: { id } });
  if (!before) return;
  await db.resultConfiguration.delete({ where: { id } });
  await recordAudit({ action: "result-config.delete", entity: "ResultConfiguration", entityId: id, before });
}

export function defaultGrades() {
  return [
    { grade: "A+", minPercent: 91, maxPercent: 100, gpa: 10, remarks: "Outstanding" },
    { grade: "A",  minPercent: 81, maxPercent: 90,  gpa: 9,  remarks: "Excellent" },
    { grade: "B+", minPercent: 71, maxPercent: 80,  gpa: 8,  remarks: "Very Good" },
    { grade: "B",  minPercent: 61, maxPercent: 70,  gpa: 7,  remarks: "Good" },
    { grade: "C+", minPercent: 51, maxPercent: 60,  gpa: 6,  remarks: "Above Average" },
    { grade: "C",  minPercent: 41, maxPercent: 50,  gpa: 5,  remarks: "Average" },
    { grade: "D",  minPercent: 33, maxPercent: 40,  gpa: 4,  remarks: "Pass" },
    { grade: "E",  minPercent: 0,  maxPercent: 32,  gpa: 0,  remarks: "Needs Improvement" },
  ];
}

export type GradeRow = z.infer<typeof gradeRowSchema>;

export function pickGrade(percent: number, grades: GradeRow[]) {
  const g = grades.find((row) => percent >= row.minPercent && percent <= row.maxPercent);
  return g ?? { grade: "E", minPercent: 0, maxPercent: 0, gpa: 0, remarks: "Needs Improvement" };
}
