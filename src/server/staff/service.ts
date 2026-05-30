import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getSchoolSettings } from "@/server/settings/service";
import { generateAndHashTempPassword } from "@/server/auth/password";
import { cached } from "@/lib/cache";

export const staffStatusOptions = ["ACTIVE", "ON_LEAVE", "INACTIVE"] as const;

const rupeesToPaise = z
  .union([z.string(), z.number()])
  .transform((v) => {
    const n = typeof v === "string" ? Number(v) : v;
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  });

const nullableStr = (max = 120) =>
  z.string().trim().max(max).optional().or(z.literal("")).transform((v) => (v ? v : null));

const nullableDate = z
  .union([z.string().min(1), z.literal("")])
  .transform((v) => (v ? new Date(v) : null))
  .nullable()
  .optional();

export const staffCreateSchema = z.object({
  // Identity
  title:       nullableStr(20),
  firstName:   z.string().trim().min(1, "First name is required").max(60),
  middleName:  nullableStr(60),
  lastName:    z.string().trim().min(1, "Last name is required").max(60),
  displayName: nullableStr(120),
  designation: z.string().trim().min(1, "Designation is required").max(60),
  email:       z.string().email("Valid email required").optional().or(z.literal("")).transform((v) => (v ? v : null)),
  phone:       nullableStr(20),
  phone2:      nullableStr(20),
  joinDate:        nullableDate,
  resignationDate: nullableDate,
  leftDate:        nullableDate,
  qualifications: z.string().max(500).optional().nullable(),
  photoUrl: z.string().url().optional().or(z.literal("")).transform((v) => (v ? v : null)),

  // Personal
  dob:          nullableDate,
  gender:       z.enum(["MALE", "FEMALE", "OTHER"]).optional().or(z.literal("")).transform((v) => (v ? v : null)).nullable(),
  birthPlace:   nullableStr(120),
  bloodGroup:   nullableStr(8),
  motherTongue: nullableStr(40),
  religion:     nullableStr(40),
  nationality:  nullableStr(40),
  address:      nullableStr(500),

  // Quick family
  fatherName: nullableStr(120),
  motherName: nullableStr(120),
  spouseName: nullableStr(120),

  // Statutory (India)
  pan:                    nullableStr(10),
  aadhaar:                nullableStr(12),
  uan:                    nullableStr(20),
  epfNumber:              nullableStr(40),
  esiNumber:              nullableStr(40),
  professionalTaxBracket: nullableStr(40),

  subjectIds: z.array(z.string()).optional().default([]),
  departmentId: z
    .union([z.string().min(1), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  basicSalary: rupeesToPaise.optional().default(0),
  hra: rupeesToPaise.optional().default(0),
  allowances: rupeesToPaise.optional().default(0),
});

export const staffUpdateSchema = staffCreateSchema.extend({
  status: z.enum(staffStatusOptions),
});

export type StaffCreateInput = z.infer<typeof staffCreateSchema>;
export type StaffUpdateInput = z.infer<typeof staffUpdateSchema>;

// ─── Queries ──────────────────────────────────────────────────────────────

async function _listStaffImpl(params: {
  page?: number;
  pageSize?: number;
  q?: string;
  designation?: string;
  status?: (typeof staffStatusOptions)[number];
  departmentId?: string;
  includeDeleted?: boolean;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, params.pageSize ?? 25));
  const skip = (page - 1) * pageSize;

  const where: Prisma.StaffWhereInput = {};
  if (!params.includeDeleted) where.deletedAt = null;
  if (params.status) where.status = params.status;
  if (params.designation) where.designation = params.designation;
  if (params.departmentId) where.departmentId = params.departmentId;
  if (params.q) {
    const q = params.q.trim();
    where.OR = [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { employeeNo: { contains: q, mode: "insensitive" } },
      { user: { email: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [total, rows] = await db.$transaction([
    db.staff.count({ where }),
    db.staff.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      include: {
        user: { select: { email: true } },
        subjects: { include: { subject: true } },
        department: { select: { id: true, name: true } },
        _count: { select: { classTeacherOf: true } },
      },
    }),
  ]);

  return {
    rows: rows.map((s) => ({
      id: s.id,
      employeeNo: s.employeeNo,
      firstName: s.firstName,
      lastName: s.lastName,
      designation: s.designation,
      email: s.user.email,
      phone: s.phone,
      status: s.status,
      photoUrl: s.photoUrl,
      deletedAt: s.deletedAt,
      subjects: s.subjects.map((ss) => ss.subject.name),
      classTeacherOfCount: s._count.classTeacherOf,
      department: s.department,
      basicSalaryPaise: s.basicSalaryPaise,
      hraPaise: s.hraPaise,
      allowancesPaise: s.allowancesPaise,
    })),
    page,
    pageSize,
    total,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

// Cached list — busted on any staff create/update/delete/separate/restore.
export const listStaff = cached(
  ["staff:list"],
  ["staff:list", "staff"],
  _listStaffImpl,
);

export const getStaffStats = cached(
  ["staff:stats"],
  ["staff:stats", "staff"],
  _getStaffStatsImpl,
);

async function _getStaffStatsImpl() {
  const [total, active, onLeave, inactive, deptCount, payrollDue] = await db.$transaction([
    db.staff.count({ where: { deletedAt: null } }),
    db.staff.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    db.staff.count({ where: { deletedAt: null, status: "ON_LEAVE" } }),
    db.staff.count({ where: { deletedAt: null, status: "INACTIVE" } }),
    db.department.count(),
    db.payroll.count({ where: { status: { in: ["DRAFT", "APPROVED"] } } }),
  ]);
  return { total, active, onLeave, inactive, deptCount, payrollDue };
}

export async function listAllStaffBrief() {
  return db.staff.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    select: { id: true, firstName: true, lastName: true, employeeNo: true },
  });
}

export async function listDesignations() {
  const rows = await db.staff.findMany({
    where: { deletedAt: null },
    distinct: ["designation"],
    select: { designation: true },
    orderBy: { designation: "asc" },
  });
  return rows.map((r) => r.designation);
}

export async function getStaffByUserId(userId: string) {
  return db.staff.findUnique({
    where: { userId },
    select: { id: true, firstName: true, lastName: true, employeeNo: true, designation: true },
  });
}

export async function getStaff(id: string) {
  return db.staff.findUnique({
    where: { id },
    include: {
      user: { select: { email: true } },
      subjects: { include: { subject: true } },
      department: true,
      classTeacherOf: {
        include: { class: true, academicYear: true },
        orderBy: [{ academicYearId: "desc" }, { name: "asc" }],
      },
    },
  });
}

export async function listAllSubjects() {
  return db.subject.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, code: true },
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────

async function nextEmployeeNumber(prefix: string) {
  const last = await db.staff.findFirst({
    where: { employeeNo: { startsWith: prefix } },
    orderBy: { employeeNo: "desc" },
    select: { employeeNo: true },
  });
  const lastNum = last
    ? Number(last.employeeNo.slice(prefix.length)) || 0
    : 0;
  return `${prefix}${String(lastNum + 1).padStart(4, "0")}`;
}

export async function createStaff(input: StaffCreateInput) {
  const settings = await getSchoolSettings();
  const employeeNo = await nextEmployeeNumber(settings.employeePrefix);
  const email = input.email ?? `${employeeNo.toLowerCase()}@staff.local`;
  // Cryptographically random temp password; raw is returned to the action
  // layer so the admin sees it ONCE and can hand it to the new employee.
  const { raw: tempPassword, passwordHash } = await generateAndHashTempPassword();
  const name = `${input.firstName} ${input.lastName}`.trim();

  const result = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: "TEACHER",
        mustChangePassword: true,
      },
    });

    const staff = await tx.staff.create({
      data: {
        userId: user.id,
        employeeNo,
        title:       input.title ?? null,
        firstName:   input.firstName.trim(),
        middleName:  input.middleName ?? null,
        lastName:    input.lastName.trim(),
        displayName: input.displayName ?? null,
        designation: input.designation.trim(),
        phone:  input.phone ?? null,
        phone2: input.phone2 ?? null,
        email,
        joinDate:        input.joinDate ?? null,
        resignationDate: input.resignationDate ?? null,
        leftDate:        input.leftDate ?? null,
        qualifications: input.qualifications ?? null,
        photoUrl: input.photoUrl ?? null,
        status: "ACTIVE",
        dob:          input.dob ?? null,
        gender:       input.gender ?? null,
        birthPlace:   input.birthPlace ?? null,
        bloodGroup:   input.bloodGroup ?? null,
        motherTongue: input.motherTongue ?? null,
        religion:     input.religion ?? null,
        nationality:  input.nationality ?? null,
        address:      input.address ?? null,
        fatherName: input.fatherName ?? null,
        motherName: input.motherName ?? null,
        spouseName: input.spouseName ?? null,
        pan:                    input.pan ?? null,
        aadhaar:                input.aadhaar ?? null,
        uan:                    input.uan ?? null,
        epfNumber:              input.epfNumber ?? null,
        esiNumber:              input.esiNumber ?? null,
        professionalTaxBracket: input.professionalTaxBracket ?? null,
        departmentId: input.departmentId ?? null,
        basicSalaryPaise: input.basicSalary ?? 0,
        hraPaise: input.hra ?? 0,
        allowancesPaise: input.allowances ?? 0,
      },
    });

    if (input.subjectIds.length > 0) {
      await tx.staffSubject.createMany({
        data: input.subjectIds.map((sid) => ({
          staffId: staff.id,
          subjectId: sid,
        })),
      });
    }

    return staff;
  });

  await recordAudit({
    action: "staff.create",
    entity: "Staff",
    entityId: result.id,
    after: { ...result, email }, // never log tempPassword
  });
  // tempPassword is returned out-of-band on the result object so the action
  // can surface it to the admin. Do NOT persist or log it anywhere.
  return Object.assign(result, { tempPassword });
}

export async function updateStaff(id: string, input: StaffUpdateInput) {
  const before = await db.staff.findUnique({
    where: { id },
    include: { subjects: true },
  });
  if (!before) throw new Error("Staff not found");
  const name = `${input.firstName} ${input.lastName}`.trim();

  const updated = await db.$transaction(async (tx) => {
    const next = await tx.staff.update({
      where: { id },
      data: {
        title:       input.title ?? null,
        firstName:   input.firstName.trim(),
        middleName:  input.middleName ?? null,
        lastName:    input.lastName.trim(),
        displayName: input.displayName ?? null,
        designation: input.designation.trim(),
        phone:  input.phone ?? null,
        phone2: input.phone2 ?? null,
        joinDate:        input.joinDate ?? null,
        resignationDate: input.resignationDate ?? null,
        leftDate:        input.leftDate ?? null,
        qualifications: input.qualifications ?? null,
        photoUrl: input.photoUrl ?? null,
        status: input.status,
        dob:          input.dob ?? null,
        gender:       input.gender ?? null,
        birthPlace:   input.birthPlace ?? null,
        bloodGroup:   input.bloodGroup ?? null,
        motherTongue: input.motherTongue ?? null,
        religion:     input.religion ?? null,
        nationality:  input.nationality ?? null,
        address:      input.address ?? null,
        fatherName: input.fatherName ?? null,
        motherName: input.motherName ?? null,
        spouseName: input.spouseName ?? null,
        pan:                    input.pan ?? null,
        aadhaar:                input.aadhaar ?? null,
        uan:                    input.uan ?? null,
        epfNumber:              input.epfNumber ?? null,
        esiNumber:              input.esiNumber ?? null,
        professionalTaxBracket: input.professionalTaxBracket ?? null,
        departmentId: input.departmentId ?? null,
        basicSalaryPaise: input.basicSalary ?? 0,
        hraPaise: input.hra ?? 0,
        allowancesPaise: input.allowances ?? 0,
        ...(input.email ? { email: input.email } : {}),
      },
    });

    await tx.user.update({
      where: { id: before.userId },
      data: { name, ...(input.email ? { email: input.email } : {}) },
    });

    // Reconcile subjects
    const currentIds = new Set(before.subjects.map((ss) => ss.subjectId));
    const nextIds = new Set(input.subjectIds);
    const toRemove = [...currentIds].filter((sid) => !nextIds.has(sid));
    const toAdd = [...nextIds].filter((sid) => !currentIds.has(sid));

    if (toRemove.length > 0) {
      await tx.staffSubject.deleteMany({
        where: { staffId: id, subjectId: { in: toRemove } },
      });
    }
    if (toAdd.length > 0) {
      await tx.staffSubject.createMany({
        data: toAdd.map((sid) => ({ staffId: id, subjectId: sid })),
      });
    }

    return next;
  });

  await recordAudit({
    action: "staff.update",
    entity: "Staff",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function softDeleteStaff(id: string) {
  const before = await db.staff.findUnique({
    where: { id },
    include: { _count: { select: { classTeacherOf: true, periods: true } } },
  });
  if (!before) throw new Error("Staff not found");
  if (before.deletedAt) return;
  if (before._count.classTeacherOf > 0) {
    throw new Error("This staff is class teacher of one or more sections. Reassign first.");
  }

  await db.$transaction([
    db.staff.update({
      where: { id },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    }),
    db.user.update({
      where: { id: before.userId },
      data: { status: "INACTIVE" },
    }),
  ]);
  await recordAudit({
    action: "staff.delete",
    entity: "Staff",
    entityId: id,
    before,
  });
}

export async function restoreStaff(id: string) {
  const before = await db.staff.findUnique({ where: { id } });
  if (!before) throw new Error("Staff not found");
  if (!before.deletedAt) return;
  await db.$transaction([
    db.staff.update({
      where: { id },
      data: { deletedAt: null, status: "ACTIVE" },
    }),
    db.user.update({
      where: { id: before.userId },
      data: { status: "ACTIVE" },
    }),
  ]);
  await recordAudit({
    action: "staff.restore",
    entity: "Staff",
    entityId: id,
    before,
  });
}

export async function getStaffActivity(staffId: string, limit = 30) {
  return db.auditLog.findMany({
    where: { entity: "Staff", entityId: staffId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
