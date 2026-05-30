import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const SEPARATION_REASONS = [
  "RESIGNATION",
  "TERMINATION",
  "RETIREMENT",
  "END_OF_CONTRACT",
  "OTHER",
] as const;

export const EXIT_CHECKLIST_ITEMS = [
  { key: "returnedLaptop",   label: "Returned laptop" },
  { key: "returnedKeys",     label: "Returned keys / ID card" },
  { key: "returnedBooks",    label: "Returned library books / materials" },
  { key: "knowledgeTransfer", label: "Knowledge transfer completed" },
  { key: "exitInterview",    label: "Exit interview done" },
  { key: "duesCleared",      label: "Dues cleared (canteen / advances)" },
  { key: "accessRevoked",    label: "Email / system access revoked" },
];

const rupeesToPaise = z
  .union([z.string(), z.number()])
  .transform((v) => {
    const n = typeof v === "string" ? Number(v) : v;
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  });

export const separationSchema = z.object({
  staffId: z.string().min(1),
  reason: z.enum(SEPARATION_REASONS),
  separationDate: z.coerce.date(),
  finalSettlement: rupeesToPaise.optional().default(0),
  exitChecklist: z.record(z.string(), z.boolean()).optional().default({}),
});

export type SeparationInput = z.infer<typeof separationSchema>;

export async function listLeftStaff(params: { q?: string }) {
  const where: Prisma.StaffWhereInput = {
    OR: [{ separationDate: { not: null } }, { status: "INACTIVE" }],
  };
  if (params.q) {
    where.AND = [
      {
        OR: [
          { firstName: { contains: params.q, mode: "insensitive" } },
          { lastName: { contains: params.q, mode: "insensitive" } },
          { employeeNo: { contains: params.q, mode: "insensitive" } },
        ],
      },
    ];
  }
  return db.staff.findMany({
    where,
    orderBy: [{ separationDate: "desc" }, { updatedAt: "desc" }],
    include: {
      department: { select: { name: true } },
      user: { select: { email: true } },
    },
  });
}

export async function separate(input: SeparationInput) {
  const before = await db.staff.findUnique({ where: { id: input.staffId } });
  if (!before) throw new Error("Staff not found");

  const updated = await db.$transaction(async (tx) => {
    const staff = await tx.staff.update({
      where: { id: input.staffId },
      data: {
        separationReason: input.reason,
        separationDate: input.separationDate,
        leftDate: input.separationDate,
        finalSettlementPaise: input.finalSettlement,
        exitChecklist: input.exitChecklist as Prisma.InputJsonValue,
        status: "INACTIVE",
      },
    });
    await tx.user.update({
      where: { id: before.userId },
      data: { status: "INACTIVE" },
    });
    return staff;
  });

  await recordAudit({
    action: "staff.separate",
    entity: "Staff",
    entityId: input.staffId,
    before,
    after: updated,
  });
  return updated;
}

export async function reactivate(staffId: string) {
  const before = await db.staff.findUnique({ where: { id: staffId } });
  if (!before) throw new Error("Staff not found");

  const updated = await db.$transaction(async (tx) => {
    const staff = await tx.staff.update({
      where: { id: staffId },
      data: {
        separationReason: null,
        separationDate: null,
        leftDate: null,
        finalSettlementPaise: 0,
        exitChecklist: undefined,
        status: "ACTIVE",
      },
    });
    await tx.user.update({
      where: { id: before.userId },
      data: { status: "ACTIVE" },
    });
    return staff;
  });

  await recordAudit({
    action: "staff.reactivate",
    entity: "Staff",
    entityId: staffId,
    before,
    after: updated,
  });
  return updated;
}

export async function updateExitChecklist(
  staffId: string,
  checklist: Record<string, boolean>,
) {
  const before = await db.staff.findUnique({ where: { id: staffId } });
  if (!before) throw new Error("Staff not found");
  const updated = await db.staff.update({
    where: { id: staffId },
    data: { exitChecklist: checklist as Prisma.InputJsonValue },
  });
  await recordAudit({
    action: "staff.exit_checklist_update",
    entity: "Staff",
    entityId: staffId,
    before,
    after: updated,
  });
  return updated;
}
