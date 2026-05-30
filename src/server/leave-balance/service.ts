import { db } from "@/lib/db";

export type LeaveBalance = {
  staffId: string;
  leaveTypeId: string;
  leaveTypeName: string;
  leaveTypeCode: string;
  leaveTypeColor: string;
  isPaid: boolean;
  year: number;
  allocated: number;
  carriedForward: number;
  taken: number;
  pending: number;
  available: number;
};

/**
 * Compute balance for one staff member across all leave types for a year.
 * Returns one row per active leave type.
 */
export async function getStaffBalances(staffId: string, year: number): Promise<LeaveBalance[]> {
  const [types, assignments, ledger, pendingApps] = await Promise.all([
    db.leaveType.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.leaveAssignment.findMany({ where: { staffId, year } }),
    db.leaveLedger.findMany({ where: { staffId, year } }),
    db.leaveApplication.findMany({
      where: {
        staffId,
        status: "PENDING",
        fromDate: {
          gte: new Date(Date.UTC(year, 0, 1)),
          lte: new Date(Date.UTC(year, 11, 31)),
        },
      },
      select: { leaveTypeId: true, daysCount: true },
    }),
  ]);

  return types.map((t) => {
    const assignment = assignments.find((a) => a.leaveTypeId === t.id);
    const allocated = assignment?.allocated ?? 0;
    const carriedForward = assignment?.carryForwardFromPrevious ?? 0;

    const typeLedger = ledger.filter((l) => l.leaveTypeId === t.id);
    const taken = typeLedger
      .filter((l) => l.reason === "LEAVE_TAKEN")
      .reduce((sum, l) => sum + Math.abs(l.change), 0);

    const pending = pendingApps
      .filter((a) => a.leaveTypeId === t.id)
      .reduce((sum, a) => sum + a.daysCount, 0);

    const available = allocated + carriedForward - taken - pending;

    return {
      staffId,
      leaveTypeId: t.id,
      leaveTypeName: t.name,
      leaveTypeCode: t.code,
      leaveTypeColor: t.color,
      isPaid: t.isPaid,
      year,
      allocated,
      carriedForward,
      taken,
      pending,
      available,
    };
  });
}

/**
 * Compute balance for one staff member + one leave type + year.
 * Used during the apply-for-leave flow to validate quota.
 */
export async function getBalance(staffId: string, leaveTypeId: string, year: number) {
  const balances = await getStaffBalances(staffId, year);
  return balances.find((b) => b.leaveTypeId === leaveTypeId);
}

/**
 * Aggregate balances across all staff (for the admin Balance overview page).
 *
 * Architectural fix: the previous version called getStaffBalances() in a
 * Promise.all over staff — N round-trips × 4 queries each = O(staff_count)
 * connections to Neon. A 200-staff school took ~50s to render this page.
 * This version runs a FIXED 5 queries in parallel regardless of N, then
 * buckets in memory.
 */
export async function listAllBalances(year: number) {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31));

  const [staff, types, assignments, ledger, pendingApps] = await Promise.all([
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeNo: true,
        designation: true,
        photoUrl: true,
        department: { select: { name: true } },
      },
    }),
    db.leaveType.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.leaveAssignment.findMany({ where: { year } }),
    db.leaveLedger.findMany({ where: { year } }),
    db.leaveApplication.findMany({
      where: {
        status: "PENDING",
        fromDate: { gte: yearStart, lte: yearEnd },
      },
      select: { staffId: true, leaveTypeId: true, daysCount: true },
    }),
  ]);

  // Bucket each input by staffId → O(1) per-staff lookup downstream.
  const assignmentsByStaff = new Map<string, typeof assignments>();
  for (const a of assignments) {
    const list = assignmentsByStaff.get(a.staffId) ?? [];
    list.push(a);
    assignmentsByStaff.set(a.staffId, list);
  }
  const ledgerByStaff = new Map<string, typeof ledger>();
  for (const l of ledger) {
    const list = ledgerByStaff.get(l.staffId) ?? [];
    list.push(l);
    ledgerByStaff.set(l.staffId, list);
  }
  const pendingByStaff = new Map<string, typeof pendingApps>();
  for (const p of pendingApps) {
    const list = pendingByStaff.get(p.staffId) ?? [];
    list.push(p);
    pendingByStaff.set(p.staffId, list);
  }

  return staff.map((s) => {
    const sAssignments = assignmentsByStaff.get(s.id) ?? [];
    const sLedger = ledgerByStaff.get(s.id) ?? [];
    const sPending = pendingByStaff.get(s.id) ?? [];
    const balances: LeaveBalance[] = types.map((t) => {
      const assignment = sAssignments.find((a) => a.leaveTypeId === t.id);
      const allocated = assignment?.allocated ?? 0;
      const carriedForward = assignment?.carryForwardFromPrevious ?? 0;
      const typeLedger = sLedger.filter((l) => l.leaveTypeId === t.id);
      const taken = typeLedger
        .filter((l) => l.reason === "LEAVE_TAKEN")
        .reduce((sum, l) => sum + Math.abs(l.change), 0);
      const pending = sPending
        .filter((p) => p.leaveTypeId === t.id)
        .reduce((sum, p) => sum + p.daysCount, 0);
      const available = allocated + carriedForward - taken - pending;
      return {
        staffId: s.id,
        leaveTypeId: t.id,
        leaveTypeName: t.name,
        leaveTypeCode: t.code,
        leaveTypeColor: t.color,
        isPaid: t.isPaid,
        year,
        allocated,
        carriedForward,
        taken,
        pending,
        available,
      };
    });
    return { staff: s, balances };
  });
}

/**
 * Total unpaid-leave days a staff member took in a given month (used by
 * payroll for pro-rata deduction).
 */
export async function unpaidLeaveDaysInMonth(
  staffId: string,
  year: number,
  monthZero: number,
): Promise<number> {
  const start = new Date(Date.UTC(year, monthZero, 1));
  const end = new Date(Date.UTC(year, monthZero + 1, 0));

  const apps = await db.leaveApplication.findMany({
    where: {
      staffId,
      status: "APPROVED",
      OR: [
        { fromDate: { gte: start, lte: end } },
        { toDate: { gte: start, lte: end } },
        { AND: [{ fromDate: { lte: start } }, { toDate: { gte: end } }] },
      ],
    },
    include: { leaveType: { select: { isPaid: true } } },
  });

  let unpaidDays = 0;
  for (const app of apps) {
    if (app.leaveType.isPaid) continue;
    // Intersect with month bounds and count days
    const from = app.fromDate > start ? app.fromDate : start;
    const to = app.toDate < end ? app.toDate : end;
    const diffDays = Math.floor((to.getTime() - from.getTime()) / 86_400_000) + 1;
    if (diffDays > 0) {
      let count = diffDays;
      // Adjust for half days only if the from/to of the original range overlaps with month
      if (app.halfDayFrom && app.fromDate >= start && app.fromDate <= end) count -= 0.5;
      if (app.halfDayTo && app.toDate >= start && app.toDate <= end) count -= 0.5;
      unpaidDays += Math.max(0, count);
    }
  }
  return unpaidDays;
}
