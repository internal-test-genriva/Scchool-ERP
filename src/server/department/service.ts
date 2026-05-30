import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { cached } from "@/lib/cache";

export const departmentSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  code: z
    .string()
    .trim()
    .min(2, "Code is required")
    .max(16)
    .regex(/^[A-Z0-9_-]+$/, "Use uppercase letters, numbers, '-' or '_'"),
  description: z.string().trim().max(500).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  headId: z
    .union([z.string().min(1), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
});

export type DepartmentInput = z.infer<typeof departmentSchema>;

async function _listDepartmentsWithCountsImpl() {
  const rows = await db.department.findMany({
    orderBy: { name: "asc" },
    include: {
      head: { select: { id: true, firstName: true, lastName: true, employeeNo: true } },
      _count: { select: { members: true } },
    },
  });
  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    code: d.code,
    description: d.description,
    head: d.head,
    memberCount: d._count.members,
    createdAt: d.createdAt,
  }));
}

// Departments rarely change; counts depend on staff so tag both.
export const listDepartmentsWithCounts = cached(
  ["departments:list-with-counts"],
  ["departments:list", "departments", "staff"],
  _listDepartmentsWithCountsImpl,
);

async function _listDepartmentsBriefImpl() {
  return db.department.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, code: true },
  });
}

// Used in every form dropdown — heavily cacheable.
export const listDepartmentsBrief = cached(
  ["departments:brief"],
  ["departments:list", "departments"],
  _listDepartmentsBriefImpl,
);

export async function getDepartment(id: string) {
  return db.department.findUnique({
    where: { id },
    include: {
      head: true,
      members: {
        where: { deletedAt: null },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        select: { id: true, firstName: true, lastName: true, employeeNo: true, designation: true, status: true, photoUrl: true },
      },
    },
  });
}

export async function createDepartment(input: DepartmentInput) {
  const exists = await db.department.findFirst({
    where: { OR: [{ code: input.code }, { name: input.name }] },
  });
  if (exists) throw new Error("Name or code already in use");

  const created = await db.department.create({
    data: {
      name: input.name,
      code: input.code,
      description: input.description ?? null,
      headId: input.headId ?? null,
    },
  });
  await recordAudit({
    action: "department.create",
    entity: "Department",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateDepartment(id: string, input: DepartmentInput) {
  const before = await db.department.findUnique({ where: { id } });
  if (!before) throw new Error("Department not found");

  if (input.code !== before.code || input.name !== before.name) {
    const clash = await db.department.findFirst({
      where: {
        AND: [
          { id: { not: id } },
          { OR: [{ code: input.code }, { name: input.name }] },
        ],
      },
    });
    if (clash) throw new Error("Name or code already in use");
  }

  const updated = await db.department.update({
    where: { id },
    data: {
      name: input.name,
      code: input.code,
      description: input.description ?? null,
      headId: input.headId ?? null,
    },
  });
  await recordAudit({
    action: "department.update",
    entity: "Department",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteDepartment(id: string) {
  const dep = await db.department.findUnique({
    where: { id },
    include: { _count: { select: { members: true } } },
  });
  if (!dep) throw new Error("Department not found");
  if (dep._count.members > 0) {
    throw new Error("Move members to another department first");
  }
  await db.department.delete({ where: { id } });
  await recordAudit({
    action: "department.delete",
    entity: "Department",
    entityId: id,
    before: dep,
  });
}
