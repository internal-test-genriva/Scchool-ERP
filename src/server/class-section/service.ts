import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { z } from "zod";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { cached } from "@/lib/cache";

export const sectionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(20, "Name must be ≤ 20 characters")
    .regex(/^[A-Za-z0-9\- ]+$/, "Use letters, numbers, spaces or '-'"),
  classId: z.string().min(1),
  academicYearId: z.string().min(1),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1").max(200),
  classTeacherId: z
    .union([z.string().min(1), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
});

export type SectionInput = z.infer<typeof sectionSchema>;

async function _listClassesWithCountsImpl(academicYearId?: string) {
  const yearId =
    academicYearId ?? (await getActiveAcademicYear())?.id;

  const classes = await db.class.findMany({
    orderBy: { rank: "asc" },
    include: {
      sections: {
        where: { academicYearId: yearId ?? "__none__" },
        select: {
          id: true,
          _count: { select: { enrollments: true } },
        },
      },
      _count: { select: { sections: true } },
    },
  });

  return classes.map((c) => {
    const studentsCount = c.sections.reduce(
      (sum, s) => sum + s._count.enrollments,
      0,
    );
    return {
      id: c.id,
      name: c.name,
      rank: c.rank,
      sectionsThisYear: c.sections.length,
      studentsThisYear: studentsCount,
      totalSectionsAllTime: c._count.sections,
    };
  });
}

// Classes change rarely; cache aggressively. Tagged "classes" + "sections"
// because the per-section count is derived from sections+enrollments.
export const listClassesWithCounts = cached(
  ["classes:list-with-counts"],
  ["classes:list", "classes", "sections", "students"],
  _listClassesWithCountsImpl,
);

export async function getClass(id: string) {
  return db.class.findUnique({ where: { id } });
}

async function _listSectionsForClassImpl(
  classId: string,
  academicYearId: string,
) {
  return db.section.findMany({
    where: { classId, academicYearId },
    orderBy: { name: "asc" },
    include: {
      classTeacher: {
        select: { id: true, firstName: true, lastName: true, employeeNo: true },
      },
      _count: { select: { enrollments: true } },
    },
  });
}

// Wrap listSectionsForClass — also derived from sections+enrollments.
export function listSectionsForClass(classId: string, academicYearId: string) {
  return cached(
    ["sections:for-class", classId, academicYearId],
    ["sections:list", "sections", "students"],
    _listSectionsForClassImpl,
  )(classId, academicYearId);
}

export type SectionBrief = {
  id: string;
  name: string;
  classId: string;
  className: string;
  label: string;
};

async function _listSectionsBriefForYearImpl(academicYearId: string): Promise<SectionBrief[]> {
  const sections = await db.section.findMany({
    where: { academicYearId },
    include: { class: true },
    orderBy: [{ class: { rank: "asc" } }, { name: "asc" }],
  });
  return sections.map((s) => ({
    id: s.id,
    name: s.name,
    classId: s.classId,
    className: s.class.name,
    label: `${s.class.name} · ${s.name}`,
  }));
}

// Heavily reused — every "section dropdown" on every form page calls this.
// Sections rarely change, perfect cache candidate.
export function listSectionsBriefForYear(academicYearId: string) {
  return cached(
    ["sections:brief-for-year", academicYearId],
    ["sections:list", "sections"],
    _listSectionsBriefForYearImpl,
  )(academicYearId);
}

async function _listTeachersBriefImpl() {
  return db.staff.findMany({
    where: { status: "ACTIVE", deletedAt: null },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    select: { id: true, firstName: true, lastName: true, employeeNo: true, designation: true },
  });
}

// Teacher dropdown source — same situation, cache it.
export const listTeachersBrief = cached(
  ["staff:teachers-brief"],
  ["staff:list", "staff"],
  _listTeachersBriefImpl,
);

export async function createSection(input: SectionInput) {
  const created = await db.section.create({
    data: {
      name: input.name,
      classId: input.classId,
      academicYearId: input.academicYearId,
      capacity: input.capacity,
      classTeacherId: input.classTeacherId ?? null,
    },
  });
  await recordAudit({
    action: "section.create",
    entity: "Section",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateSection(id: string, input: SectionInput) {
  const before = await db.section.findUnique({ where: { id } });
  if (!before) throw new Error("Section not found");

  const updated = await db.section.update({
    where: { id },
    data: {
      name: input.name,
      capacity: input.capacity,
      classTeacherId: input.classTeacherId ?? null,
    },
  });
  await recordAudit({
    action: "section.update",
    entity: "Section",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteSection(id: string) {
  const section = await db.section.findUnique({
    where: { id },
    include: { _count: { select: { enrollments: true, periods: true } } },
  });
  if (!section) throw new Error("Section not found");
  if (section._count.enrollments > 0) {
    throw new Error("This section has students enrolled. Move them first.");
  }
  if (section._count.periods > 0) {
    throw new Error("This section has timetable periods. Remove them first.");
  }
  await db.section.delete({ where: { id } });
  await recordAudit({
    action: "section.delete",
    entity: "Section",
    entityId: id,
    before: section,
  });
}
