import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { getActiveAcademicYear } from "@/server/academic-year/service";

function startOfDayUTC(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDaysUTC(d: Date, n: number) {
  const c = new Date(d);
  c.setUTCDate(c.getUTCDate() + n);
  return c;
}

function fmtShortDate(d: Date) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(d);
}

/**
 * Heavy aggregator: ~38 Postgres calls per invocation. We cache the
 * result for 60 seconds so rapid back-button / tab-switching doesn't
 * re-run the whole battery. The data is "school-wide stats, slightly
 * stale" — perfectly fine for a dashboard. Tagged "dashboard:stats" so
 * any future revalidate workflow can bust it explicitly.
 */
export const getDashboardStats = unstable_cache(
  () => _getDashboardStatsImpl(),
  ["dashboard:stats:v1"],
  { revalidate: 60, tags: ["dashboard:stats"] },
);

async function _getDashboardStatsImpl() {
  const activeYear = await getActiveAcademicYear();
  const today = startOfDayUTC();
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const yearStart = new Date(Date.UTC(today.getUTCFullYear(), 0, 1));
  const last30Start = addDaysUTC(today, -29);
  const sixMonthsAgo = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1));

  // ─── Headline counts ───────────────────────────────────────────────────
  const [
    studentsActive, studentsAlumni, studentsLeft,
    studentsMale, studentsFemale,
    staffActive, staffOnLeave, staffLeft,
    classesCount, sectionsThisYear, subjectsCount,
    departmentsCount,
  ] = await Promise.all([
    db.student.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    db.student.count({ where: { status: "ALUMNI" } }),
    db.student.count({ where: { deletedAt: { not: null } } }),
    db.student.count({ where: { deletedAt: null, gender: "MALE" } }),
    db.student.count({ where: { deletedAt: null, gender: "FEMALE" } }),
    db.staff.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    db.staff.count({ where: { deletedAt: null, status: "ON_LEAVE" } }),
    db.staff.count({ where: { deletedAt: { not: null } } }),
    db.class.count(),
    activeYear ? db.section.count({ where: { academicYearId: activeYear.id } }) : 0,
    db.subject.count(),
    db.department.count(),
  ]);

  // ─── Today's attendance snapshot ───────────────────────────────────────
  const [presentToday, absentToday, lateToday, excusedToday] = await Promise.all([
    db.attendance.count({ where: { date: today, status: "PRESENT" } }),
    db.attendance.count({ where: { date: today, status: "ABSENT" } }),
    db.attendance.count({ where: { date: today, status: "LATE" } }),
    db.attendance.count({ where: { date: today, status: "EXCUSED" } }),
  ]);
  const attendanceMarkedToday = presentToday + absentToday + lateToday + excusedToday;
  const attendancePctToday =
    attendanceMarkedToday > 0
      ? Math.round(((presentToday + lateToday) / attendanceMarkedToday) * 100)
      : 0;

  // ─── 30-day attendance trend (line chart) ──────────────────────────────
  const last30Rows = await db.attendance.findMany({
    where: { date: { gte: last30Start, lte: today } },
    select: { date: true, status: true },
  });
  const dayMap = new Map<string, { p: number; a: number; total: number }>();
  for (let i = 0; i < 30; i++) {
    const d = addDaysUTC(last30Start, i);
    dayMap.set(d.toISOString().slice(0, 10), { p: 0, a: 0, total: 0 });
  }
  for (const r of last30Rows) {
    const k = r.date.toISOString().slice(0, 10);
    const c = dayMap.get(k);
    if (!c) continue;
    if (r.status === "PRESENT" || r.status === "LATE") c.p++;
    if (r.status === "ABSENT") c.a++;
    c.total++;
  }
  const attendanceTrend = [...dayMap.entries()].map(([k, v]) => ({
    date: k,
    label: fmtShortDate(new Date(k)),
    present: v.p,
    absent: v.a,
    pct: v.total > 0 ? Math.round((v.p / v.total) * 100) : 0,
  }));

  // ─── Class-wise strength (horizontal bars) ─────────────────────────────
  const classStrengthRaw = activeYear
    ? await db.studentEnrollment.groupBy({
        by: ["sectionId"],
        where: { academicYearId: activeYear.id },
        _count: { _all: true },
      })
    : [];
  const sectionMeta = activeYear
    ? await db.section.findMany({
        where: { academicYearId: activeYear.id },
        include: { class: true },
      })
    : [];
  const sectionByIds = new Map(sectionMeta.map((s) => [s.id, s]));
  const classTotals = new Map<string, { rank: number; label: string; value: number }>();
  for (const r of classStrengthRaw) {
    const s = sectionByIds.get(r.sectionId);
    if (!s) continue;
    const cur = classTotals.get(s.class.id) ?? { rank: s.class.rank, label: s.class.name, value: 0 };
    cur.value += r._count._all;
    classTotals.set(s.class.id, cur);
  }
  const classStrength = [...classTotals.values()].sort((a, b) => a.rank - b.rank);

  // ─── Staff by department (donut) ───────────────────────────────────────
  const staffByDeptRaw = await db.staff.groupBy({
    by: ["departmentId"],
    where: { deletedAt: null, status: { not: "INACTIVE" } },
    _count: { _all: true },
  });
  const deptMeta = await db.department.findMany({ select: { id: true, name: true } });
  const deptName = new Map(deptMeta.map((d) => [d.id, d.name]));
  const palette = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#06b6d4", "#a855f7", "#ec4899", "#84cc16", "#f97316", "#0ea5e9"];
  const staffByDept = staffByDeptRaw
    .map((r, i) => ({
      label: r.departmentId ? deptName.get(r.departmentId) ?? "Unknown" : "Unassigned",
      value: r._count._all,
      color: palette[i % palette.length],
    }))
    .sort((a, b) => b.value - a.value);

  // ─── Payroll (this month) ──────────────────────────────────────────────
  const payrollThisMonth = await db.payroll.findMany({
    where: { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1 },
    select: { netPaise: true, status: true },
  });
  const payrollTotalPaise = payrollThisMonth.reduce((t, p) => t + p.netPaise, 0);
  const payrollPaidPaise = payrollThisMonth
    .filter((p) => p.status === "PAID")
    .reduce((t, p) => t + p.netPaise, 0);
  const payrollByStatus = {
    DRAFT: payrollThisMonth.filter((p) => p.status === "DRAFT").length,
    APPROVED: payrollThisMonth.filter((p) => p.status === "APPROVED").length,
    PAID: payrollThisMonth.filter((p) => p.status === "PAID").length,
    CANCELLED: payrollThisMonth.filter((p) => p.status === "CANCELLED").length,
  };

  // ─── Payroll 6-month trend ─────────────────────────────────────────────
  const payroll6moRows = await db.payroll.findMany({
    where: {
      OR: Array.from({ length: 6 }, (_, i) => {
        const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
        return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
      }),
    },
    select: { year: true, month: true, netPaise: true },
  });
  const payrollTrend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5 + i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const sum = payroll6moRows
      .filter((r) => r.year === y && r.month === m)
      .reduce((t, r) => t + r.netPaise, 0);
    return {
      label: d.toLocaleString("en-IN", { month: "short" }),
      value: Math.round(sum / 100),
    };
  });

  // ─── Today operational widgets ─────────────────────────────────────────
  const [punchesIn, punchesOut, todayLeaves, todayExitPasses, todayInquiries] = await Promise.all([
    db.punch.count({ where: { timestamp: { gte: today }, type: "IN" } }),
    db.punch.count({ where: { timestamp: { gte: today }, type: "OUT" } }),
    db.leaveApplication.count({
      where: { status: "APPROVED", fromDate: { lte: today }, toDate: { gte: today } },
    }),
    db.exitPass.count({ where: { date: today, status: { in: ["APPROVED", "ACTIVE"] } } }),
    db.inquiry.count({ where: { createdAt: { gte: today } } }),
  ]);

  // ─── Pending review queues ─────────────────────────────────────────────
  const [pendingLeaves, pendingInquiries, newFeedback, pendingExitPasses] = await Promise.all([
    db.leaveApplication.count({ where: { status: "PENDING" } }),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.feedback.count({ where: { status: "NEW" } }),
    db.exitPass.count({ where: { status: "PENDING" } }),
  ]);

  // ─── Today's birthdays (head + count) ──────────────────────────────────
  const month = today.getUTCMonth() + 1;
  const day = today.getUTCDate();
  const birthdays = await db.$queryRawUnsafe<
    Array<{ id: string; firstName: string; lastName: string; admissionNo: string; photoUrl: string | null; dob: Date }>
  >(`
    SELECT id, "firstName", "lastName", "admissionNo", "photoUrl", dob
    FROM "Student"
    WHERE "deletedAt" IS NULL AND status = 'ACTIVE' AND dob IS NOT NULL
      AND EXTRACT(MONTH FROM dob) = ${month} AND EXTRACT(DAY FROM dob) = ${day}
    ORDER BY "firstName" ASC
    LIMIT 6
  `);

  // ─── Fees collected this month / pending dues ──────────────────────────
  const [paidThisMonth, pendingInvoices] = await Promise.all([
    db.payment.aggregate({
      _sum: { amountPaise: true },
      where: { paidAt: { gte: monthStart } },
    }),
    db.invoice.aggregate({
      _sum: { totalPaise: true, paidPaise: true },
      where: { status: { in: ["PENDING", "PARTIAL"] } },
    }),
  ]);
  const feesPaidMonth = paidThisMonth._sum.amountPaise ?? 0;
  const feesPending =
    (pendingInvoices._sum.totalPaise ?? 0) - (pendingInvoices._sum.paidPaise ?? 0);

  // ─── Admissions trend (last 12 months) ─────────────────────────────────
  const admissionsRaw = await db.$queryRawUnsafe<
    Array<{ year: number; month: number; count: number }>
  >(`
    SELECT EXTRACT(YEAR FROM "createdAt")::int  AS year,
           EXTRACT(MONTH FROM "createdAt")::int AS month,
           COUNT(*)::int                        AS count
    FROM "Student"
    WHERE "createdAt" >= NOW() - INTERVAL '12 months'
    GROUP BY 1, 2
    ORDER BY 1, 2
  `);
  const admissionsTrend = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11 + i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const found = admissionsRaw.find((r) => r.year === y && r.month === m);
    return { label: d.toLocaleString("en-IN", { month: "short" }), value: found?.count ?? 0 };
  });

  // ─── Recent audit activity ─────────────────────────────────────────────
  const recentActivity = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  // ─── Year-to-date counters for delta vs prior period ───────────────────
  const yearAdmissions = await db.student.count({
    where: { createdAt: { gte: yearStart } },
  });

  void sixMonthsAgo;
  return {
    activeYear,
    headline: {
      studentsActive,
      studentsAlumni,
      studentsLeft,
      studentsMale,
      studentsFemale,
      staffActive,
      staffOnLeave,
      staffLeft,
      classesCount,
      sectionsThisYear,
      subjectsCount,
      departmentsCount,
      yearAdmissions,
    },
    todayAttendance: {
      present: presentToday,
      absent: absentToday,
      late: lateToday,
      excused: excusedToday,
      pct: attendancePctToday,
      marked: attendanceMarkedToday,
    },
    attendanceTrend,
    classStrength,
    staffByDept,
    payroll: {
      totalPaise: payrollTotalPaise,
      paidPaise: payrollPaidPaise,
      byStatus: payrollByStatus,
      count: payrollThisMonth.length,
    },
    payrollTrend,
    today: {
      punchesIn,
      punchesOut,
      leaves: todayLeaves,
      exitPasses: todayExitPasses,
      inquiries: todayInquiries,
    },
    pending: {
      leaves: pendingLeaves,
      inquiries: pendingInquiries,
      feedback: newFeedback,
      exitPasses: pendingExitPasses,
    },
    birthdays,
    fees: {
      paidThisMonthPaise: feesPaidMonth,
      pendingPaise: feesPending,
    },
    admissionsTrend,
    recentActivity,
  };
}
