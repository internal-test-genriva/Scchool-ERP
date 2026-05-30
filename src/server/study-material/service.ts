import { z } from "zod";
import type { Prisma, StudyMaterialKind, StudyMaterialStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const materialKinds = ["NOTES", "SLIDES", "BOOK", "REFERENCE", "WORKSHEET", "OTHER"] as const;
export const materialStatuses = ["DRAFT", "PUBLISHED"] as const;

export const studyMaterialSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional().nullable(),
  kind: z.enum(materialKinds).default("NOTES"),
  subjectId: z.string().optional().nullable(),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  url: z.string().url(),
  thumbnailUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  uploadedById: z.string().optional().nullable(),
  status: z.enum(materialStatuses).default("PUBLISHED"),
  tags: z.string().max(200).optional().nullable(),
});

export type StudyMaterialInput = z.infer<typeof studyMaterialSchema>;

export async function listStudyMaterials(params: {
  q?: string;
  kind?: StudyMaterialKind;
  subjectId?: string;
  classId?: string;
  status?: StudyMaterialStatus;
} = {}) {
  const where: Prisma.StudyMaterialWhereInput = {};
  if (params.kind) where.kind = params.kind;
  if (params.subjectId) where.subjectId = params.subjectId;
  if (params.classId) where.classId = params.classId;
  if (params.status) where.status = params.status;
  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
      { tags: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return db.studyMaterial.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function createStudyMaterial(input: StudyMaterialInput) {
  const created = await db.studyMaterial.create({
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      kind: input.kind as StudyMaterialKind,
      subjectId: input.subjectId ?? null,
      classId: input.classId ?? null,
      sectionId: input.sectionId ?? null,
      url: input.url,
      thumbnailUrl: input.thumbnailUrl ?? null,
      uploadedById: input.uploadedById ?? null,
      status: input.status as StudyMaterialStatus,
      tags: input.tags ?? null,
    },
  });
  await recordAudit({
    action: "study_material.create",
    entity: "StudyMaterial",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateStudyMaterial(id: string, input: StudyMaterialInput) {
  const before = await db.studyMaterial.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.studyMaterial.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description ?? null,
      kind: input.kind as StudyMaterialKind,
      subjectId: input.subjectId ?? null,
      classId: input.classId ?? null,
      sectionId: input.sectionId ?? null,
      url: input.url,
      thumbnailUrl: input.thumbnailUrl ?? null,
      status: input.status as StudyMaterialStatus,
      tags: input.tags ?? null,
    },
  });
  await recordAudit({
    action: "study_material.update",
    entity: "StudyMaterial",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteStudyMaterial(id: string) {
  const before = await db.studyMaterial.findUnique({ where: { id } });
  if (!before) return;
  await db.studyMaterial.delete({ where: { id } });
  await recordAudit({
    action: "study_material.delete",
    entity: "StudyMaterial",
    entityId: id,
    before,
  });
}

export async function materialStats() {
  const [total, published, drafts] = await Promise.all([
    db.studyMaterial.count(),
    db.studyMaterial.count({ where: { status: "PUBLISHED" } }),
    db.studyMaterial.count({ where: { status: "DRAFT" } }),
  ]);
  return { total, published, drafts };
}
