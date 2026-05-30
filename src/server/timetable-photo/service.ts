import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const timetablePhotoSchema = z.object({
  title: z.string().trim().min(1).max(160),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  academicYearId: z.string().optional().nullable(),
  weekStart: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  photoUrl: z.string().min(1),
  notes: z.string().max(500).optional().nullable(),
});
export type TimetablePhotoInput = z.infer<typeof timetablePhotoSchema>;

export async function listTimetablePhotos(params: {
  classId?: string; sectionId?: string; q?: string;
} = {}) {
  const where: Prisma.TimetablePhotoWhereInput = {};
  if (params.classId) where.classId = params.classId;
  if (params.sectionId) where.sectionId = params.sectionId;
  if (params.q) where.title = { contains: params.q, mode: "insensitive" };
  return db.timetablePhoto.findMany({ where, orderBy: { uploadedAt: "desc" }, take: 200 });
}

export async function createTimetablePhoto(input: TimetablePhotoInput, uploadedById?: string) {
  const created = await db.timetablePhoto.create({
    data: {
      title: input.title.trim(),
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      academicYearId: input.academicYearId || null,
      weekStart: input.weekStart ? new Date(`${input.weekStart}T00:00:00.000Z`) : null,
      photoUrl: input.photoUrl,
      notes: input.notes || null,
      uploadedById: uploadedById || null,
    },
  });
  await recordAudit({ action: "timetable-photo.create", entity: "TimetablePhoto", entityId: created.id, after: created });
  return created;
}

export async function updateTimetablePhoto(id: string, input: TimetablePhotoInput) {
  const before = await db.timetablePhoto.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.timetablePhoto.update({
    where: { id },
    data: {
      title: input.title.trim(),
      classId: input.classId || null,
      sectionId: input.sectionId || null,
      academicYearId: input.academicYearId || null,
      weekStart: input.weekStart ? new Date(`${input.weekStart}T00:00:00.000Z`) : null,
      photoUrl: input.photoUrl,
      notes: input.notes || null,
    },
  });
  await recordAudit({ action: "timetable-photo.update", entity: "TimetablePhoto", entityId: id, before, after: updated });
  return updated;
}

export async function deleteTimetablePhoto(id: string) {
  const before = await db.timetablePhoto.findUnique({ where: { id } });
  if (!before) return;
  await db.timetablePhoto.delete({ where: { id } });
  await recordAudit({ action: "timetable-photo.delete", entity: "TimetablePhoto", entityId: id, before });
}
