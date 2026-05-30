import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { getSchoolSettings } from "@/server/settings/service";
import { generateAndHashTempPassword } from "@/server/auth/password";
import { cached } from "@/lib/cache";

// ─── Schemas ──────────────────────────────────────────────────────────────

export const studentStatusOptions = ["ACTIVE", "INACTIVE", "ALUMNI"] as const;
export const genderOptions = ["MALE", "FEMALE", "OTHER"] as const;

export const studentCreateSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  email: z.string().email().optional().or(z.literal("")).transform((v) => (v ? v : null)),
  gender: z.enum(genderOptions).optional().nullable(),
  dob: z
    .union([z.string().min(1), z.literal("")])
    .transform((v) => (v ? new Date(v) : null))
    .nullable()
    .optional(),
  bloodGroup: z.string().max(5).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  photoUrl: z.string().url().optional().or(z.literal("")).transform((v) => (v ? v : null)),
  rollNo: z.string().max(20).optional().nullable(),
  sectionId: z
    .union([z.string().min(1), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
});

export const studentUpdateSchema = studentCreateSchema.extend({
  status: z.enum(studentStatusOptions),
});

export type StudentCreateInput = z.infer<typeof studentCreateSchema>;
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>;

// ─── Queries ──────────────────────────────────────────────────────────────

export type StudentListParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  classId?: string;
  sectionId?: string;
  status?: (typeof studentStatusOptions)[number];
  includeDeleted?: boolean;
};

async function _listStudentsImpl(params: StudentListParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, params.pageSize ?? 25));
  const skip = (page - 1) * pageSize;

  const activeYear = await getActiveAcademicYear();

  const where: Prisma.StudentWhereInput = {};
  if (!params.includeDeleted) where.deletedAt = null;
  if (params.status) where.status = params.status;

  if (params.q) {
    const q = params.q.trim();
    where.OR = [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { admissionNo: { contains: q, mode: "insensitive" } },
      { user: { email: { contains: q, mode: "insensitive" } } },
    ];
  }

  if (activeYear && (params.classId || params.sectionId)) {
    where.enrollments = {
      some: {
        academicYearId: activeYear.id,
        ...(params.sectionId
          ? { sectionId: params.sectionId }
          : { section: { classId: params.classId } }),
      },
    };
  }

  const [total, rows] = await db.$transaction([
    db.student.count({ where }),
    db.student.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      include: {
        user: { select: { email: true } },
        enrollments: {
          where: { academicYearId: activeYear?.id ?? "__none__" },
          include: { section: { include: { class: true } } },
          take: 1,
        },
      },
    }),
  ]);

  return {
    rows: rows.map((s) => ({
      id: s.id,
      admissionNo: s.admissionNo,
      rollNo: s.rollNo,
      firstName: s.firstName,
      lastName: s.lastName,
      email: s.user.email,
      phone: s.phone,
      gender: s.gender,
      status: s.status,
      photoUrl: s.photoUrl,
      deletedAt: s.deletedAt,
      currentClass:
        s.enrollments && s.enrollments[0]
          ? `${s.enrollments[0].section.class.name} · ${s.enrollments[0].section.name}`
          : null,
      currentSectionId: s.enrollments && s.enrollments[0] ? s.enrollments[0].section.id : null,
    })),
    page,
    pageSize,
    total,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

// Cached list query — tagged "students:list" + "students". Any student
// create/update/delete/import action calls invalidate(["students:list", ...])
// so the next list page render fetches fresh and re-caches.
export const listStudents = cached(
  ["students:list"],
  ["students:list", "students"],
  _listStudentsImpl,
);

async function _getStudentImpl(id: string) {
  const student = await db.student.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, status: true } },
      enrollments: {
        include: {
          academicYear: true,
          section: { include: { class: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      guardians: { include: { parent: true } },
      // StudentDocument was removed in cleanup Step 3 — the certificates
      // surface (StudentCertificate) is the supported document path now.
    },
  });
  return student;
}

// Per-student detail cache. The `id` is part of the cache key AND the tag,
// so updates only bust the one student's detail (other students stay warm).
export function getStudent(id: string) {
  return cached(
    ["students:detail", id],
    [`students:detail:${id}`, "students"],
    _getStudentImpl,
  )(id);
}

// ─── Mutations ────────────────────────────────────────────────────────────

async function nextAdmissionNumber(prefix: string) {
  const last = await db.student.findFirst({
    where: { admissionNo: { startsWith: prefix } },
    orderBy: { admissionNo: "desc" },
    select: { admissionNo: true },
  });
  const lastNum = last
    ? Number(last.admissionNo.slice(prefix.length)) || 0
    : 0;
  const next = lastNum + 1;
  return `${prefix}${String(next).padStart(5, "0")}`;
}

export async function createStudent(input: StudentCreateInput) {
  const settings = await getSchoolSettings();
  const activeYear = await getActiveAcademicYear();

  const admissionNo = await nextAdmissionNumber(settings.admissionPrefix);
  const email = input.email ?? `${admissionNo.toLowerCase()}@students.local`;
  // Random temp password — replaces the old "lowercased admissionNo" pattern
  // which was trivially guessable. Raw returned out-of-band to the action.
  const { raw: tempPassword, passwordHash } = await generateAndHashTempPassword();
  const name = `${input.firstName} ${input.lastName}`.trim();

  const result = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: "STUDENT",
        mustChangePassword: true,
      },
    });

    const student = await tx.student.create({
      data: {
        userId: user.id,
        admissionNo,
        rollNo: input.rollNo ?? null,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        dob: input.dob ?? null,
        gender: input.gender ?? null,
        bloodGroup: input.bloodGroup ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        photoUrl: input.photoUrl ?? null,
        status: "ACTIVE",
      },
    });

    if (activeYear && input.sectionId) {
      await tx.studentEnrollment.create({
        data: {
          studentId: student.id,
          academicYearId: activeYear.id,
          sectionId: input.sectionId,
          rollNo: input.rollNo ?? null,
        },
      });
    }

    return student;
  });

  await recordAudit({
    action: "student.create",
    entity: "Student",
    entityId: result.id,
    after: { ...result, email }, // never log tempPassword
  });
  return Object.assign(result, { tempPassword });
}

export async function updateStudent(id: string, input: StudentUpdateInput) {
  const before = await db.student.findUnique({
    where: { id },
    include: { enrollments: true },
  });
  if (!before) throw new Error("Student not found");

  const activeYear = await getActiveAcademicYear();
  const name = `${input.firstName} ${input.lastName}`.trim();

  const updated = await db.$transaction(async (tx) => {
    const next = await tx.student.update({
      where: { id },
      data: {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        rollNo: input.rollNo ?? null,
        dob: input.dob ?? null,
        gender: input.gender ?? null,
        bloodGroup: input.bloodGroup ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        photoUrl: input.photoUrl ?? null,
        status: input.status,
      },
    });

    await tx.user.update({
      where: { id: before.userId },
      data: { name, ...(input.email ? { email: input.email } : {}) },
    });

    // Move enrollment if section changed for the active year
    if (activeYear) {
      const current = before.enrollments.find(
        (e) => e.academicYearId === activeYear.id,
      );
      if (input.sectionId && input.sectionId !== current?.sectionId) {
        if (current) {
          await tx.studentEnrollment.update({
            where: { id: current.id },
            data: { sectionId: input.sectionId, rollNo: input.rollNo ?? null },
          });
        } else {
          await tx.studentEnrollment.create({
            data: {
              studentId: id,
              academicYearId: activeYear.id,
              sectionId: input.sectionId,
              rollNo: input.rollNo ?? null,
            },
          });
        }
      } else if (current && input.rollNo && current.rollNo !== input.rollNo) {
        await tx.studentEnrollment.update({
          where: { id: current.id },
          data: { rollNo: input.rollNo },
        });
      }
    }

    return next;
  });

  await recordAudit({
    action: "student.update",
    entity: "Student",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function softDeleteStudent(id: string) {
  const before = await db.student.findUnique({ where: { id } });
  if (!before) throw new Error("Student not found");
  if (before.deletedAt) return;

  await db.$transaction([
    db.student.update({
      where: { id },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    }),
    db.user.update({
      where: { id: before.userId },
      data: { status: "INACTIVE" },
    }),
  ]);
  await recordAudit({
    action: "student.delete",
    entity: "Student",
    entityId: id,
    before,
  });
}

export async function restoreStudent(id: string) {
  const before = await db.student.findUnique({ where: { id } });
  if (!before) throw new Error("Student not found");
  if (!before.deletedAt) return;

  await db.$transaction([
    db.student.update({
      where: { id },
      data: { deletedAt: null, status: "ACTIVE" },
    }),
    db.user.update({
      where: { id: before.userId },
      data: { status: "ACTIVE" },
    }),
  ]);
  await recordAudit({
    action: "student.restore",
    entity: "Student",
    entityId: id,
    before,
  });
}

export async function getStudentActivity(studentId: string, limit = 30) {
  return db.auditLog.findMany({
    where: { entity: "Student", entityId: studentId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

// ─── Stats (for the directory) ────────────────────────────────────────────

async function _studentStatsImpl() {
  const activeYear = await getActiveAcademicYear();
  const [total, male, female, alumni, left] = await Promise.all([
    db.student.count({ where: { deletedAt: null } }),
    db.student.count({ where: { deletedAt: null, gender: "MALE" } }),
    db.student.count({ where: { deletedAt: null, gender: "FEMALE" } }),
    db.student.count({ where: { status: "ALUMNI" } }),
    db.student.count({ where: { deletedAt: { not: null } } }),
  ]);
  const enrolledThisYear = activeYear
    ? await db.studentEnrollment.count({ where: { academicYearId: activeYear.id } })
    : 0;
  return { total, male, female, alumni, left, enrolledThisYear };
}

// Cached — 6 count queries on every directory load. Tagged students:stats
// so any student create/delete invalidates it. Active-year change doesn't
// invalidate this directly (rare event), but the 60s revalidate covers it.
export const studentStats = cached(
  ["students:stats"],
  ["students:stats", "students"],
  _studentStatsImpl,
);

// ─── Bulk multi-edit ──────────────────────────────────────────────────────

export const bulkEditSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1),
  status: z.enum(studentStatusOptions).optional().nullable(),
  sectionId: z.string().optional().nullable(),
  bloodGroup: z.string().max(5).optional().nullable(),
  category: z.string().max(20).optional().nullable(),
  religion: z.string().max(40).optional().nullable(),
});

export type BulkEditInput = z.infer<typeof bulkEditSchema>;

export async function bulkEditStudents(input: BulkEditInput) {
  const activeYear = await getActiveAcademicYear();

  let updated = 0;
  await db.$transaction(async (tx) => {
    const data: Record<string, unknown> = {};
    if (input.status) data.status = input.status;
    if (input.bloodGroup) data.bloodGroup = input.bloodGroup;
    if (input.category) data.category = input.category;
    if (input.religion) data.religion = input.religion;
    if (Object.keys(data).length > 0) {
      const r = await tx.student.updateMany({
        where: { id: { in: input.studentIds } },
        data: data as Prisma.StudentUpdateManyMutationInput,
      });
      updated = r.count;
    }
    if (input.sectionId && activeYear) {
      // Move active-year enrollments to a new section in bulk
      await tx.studentEnrollment.updateMany({
        where: { studentId: { in: input.studentIds }, academicYearId: activeYear.id },
        data: { sectionId: input.sectionId },
      });
    }
  });

  await recordAudit({
    action: "student.bulk_edit",
    entity: "Student",
    after: { count: input.studentIds.length, fields: Object.keys(input).filter((k) => k !== "studentIds" && (input as Record<string, unknown>)[k]) },
  });
  return { updated };
}

// ─── Bulk roll-number assignment ──────────────────────────────────────────

export const rollNumberAssignSchema = z.object({
  sectionId: z.string().min(1),
  mode: z.enum(["ALPHA", "DOB", "ADMISSION", "MANUAL"]).default("ALPHA"),
  prefix: z.string().max(6).default(""),
  startFrom: z.coerce.number().int().min(1).default(1),
  manual: z.array(z.object({ studentId: z.string(), rollNo: z.string() })).optional(),
});

export type RollNumberAssignInput = z.infer<typeof rollNumberAssignSchema>;

export async function assignRollNumbers(input: RollNumberAssignInput) {
  const activeYear = await getActiveAcademicYear();
  if (!activeYear) throw new Error("No active academic year");

  const enrollments = await db.studentEnrollment.findMany({
    where: { sectionId: input.sectionId, academicYearId: activeYear.id },
    include: {
      student: { select: { id: true, firstName: true, lastName: true, dob: true, admissionNo: true } },
    },
  });

  if (enrollments.length === 0) return { updated: 0 };

  let ordered: typeof enrollments;
  if (input.mode === "MANUAL" && input.manual) {
    // skip ordering; we'll apply manual map
    ordered = enrollments;
  } else if (input.mode === "DOB") {
    ordered = [...enrollments].sort((a, b) => {
      const ad = a.student.dob?.getTime() ?? 0;
      const bd = b.student.dob?.getTime() ?? 0;
      return ad - bd;
    });
  } else if (input.mode === "ADMISSION") {
    ordered = [...enrollments].sort((a, b) =>
      a.student.admissionNo.localeCompare(b.student.admissionNo),
    );
  } else {
    ordered = [...enrollments].sort((a, b) => {
      const an = `${a.student.firstName} ${a.student.lastName}`;
      const bn = `${b.student.firstName} ${b.student.lastName}`;
      return an.localeCompare(bn);
    });
  }

  // Build the (studentId, enrollmentId, rollNo) tuples to assign.
  // Previously this ran 2*N sequential updates inside a 60s transaction —
  // too slow for big sections and unnecessarily lock-heavy. We now batch
  // both tables with one raw UPDATE … CASE per table, so the whole bulk
  // operation is two statements regardless of section size.
  type Assignment = { studentId: string; enrollmentId: string; rollNo: string };
  let assignments: Assignment[] = [];

  if (input.mode === "MANUAL" && input.manual) {
    const byStudent = new Map(ordered.map((e) => [e.studentId, e.id]));
    for (const m of input.manual) {
      const enrolId = byStudent.get(m.studentId);
      if (!enrolId) continue;
      assignments.push({ studentId: m.studentId, enrollmentId: enrolId, rollNo: m.rollNo });
    }
  } else {
    let n = input.startFrom;
    assignments = ordered.map((e) => ({
      studentId: e.studentId,
      enrollmentId: e.id,
      rollNo: `${input.prefix}${n++}`,
    }));
  }

  if (assignments.length === 0) {
    return { updated: 0 };
  }

  // Build CASE expressions safely via Prisma.sql tagged template — every value
  // is parameterised, so injection is impossible even with caller-supplied
  // rollNo strings.
  function quote(s: string) {
    return Prisma.sql`${s}`;
  }
  const enrollmentCases = Prisma.join(
    assignments.map((a) => Prisma.sql`WHEN ${a.enrollmentId} THEN ${a.rollNo}`),
    " ",
  );
  const studentCases = Prisma.join(
    assignments.map((a) => Prisma.sql`WHEN ${a.studentId} THEN ${a.rollNo}`),
    " ",
  );
  const enrollmentIds = Prisma.join(assignments.map((a) => quote(a.enrollmentId)));
  const studentIds = Prisma.join(assignments.map((a) => quote(a.studentId)));

  await db.$transaction([
    db.$executeRaw`
      UPDATE "StudentEnrollment"
      SET "rollNo" = CASE "id" ${enrollmentCases} END
      WHERE "id" IN (${enrollmentIds})
    `,
    db.$executeRaw`
      UPDATE "Student"
      SET "rollNo" = CASE "id" ${studentCases} END
      WHERE "id" IN (${studentIds})
    `,
  ]);
  const updated = assignments.length;

  await recordAudit({
    action: "student.bulk_roll_assign",
    entity: "Student",
    after: { sectionId: input.sectionId, mode: input.mode, updated },
  });

  return { updated };
}

export async function listForSectionWithRoll(sectionId: string) {
  const activeYear = await getActiveAcademicYear();
  if (!activeYear) return [];
  const enrollments = await db.studentEnrollment.findMany({
    where: { sectionId, academicYearId: activeYear.id },
    include: {
      student: {
        select: {
          id: true, firstName: true, lastName: true, admissionNo: true, photoUrl: true, dob: true,
        },
      },
    },
    orderBy: [{ rollNo: "asc" }, { student: { firstName: "asc" } }],
  });
  return enrollments.map((e) => ({
    enrolmentId: e.id,
    studentId: e.student.id,
    name: `${e.student.firstName} ${e.student.lastName}`,
    admissionNo: e.student.admissionNo,
    photoUrl: e.student.photoUrl,
    rollNo: e.rollNo,
    dob: e.student.dob,
  }));
}

export async function listAllStudentsBrief() {
  return db.student.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      admissionNo: true,
      photoUrl: true,
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
}
