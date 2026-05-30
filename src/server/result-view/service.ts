import { db } from "@/lib/db";
import { pickGrade, defaultGrades, type GradeRow } from "@/server/result-config/service";

export async function getResultsForActivity(activityId: string) {
  const activity = await db.examActivity.findUnique({
    where: { id: activityId },
    include: { typeOfExam: true, pattern: true },
  });
  if (!activity) return null;
  const entries = await db.markEntry.findMany({
    where: { examActivityId: activityId },
    orderBy: { marksObtained: "desc" },
  });
  const studentIds = entries.map((e) => e.studentId);
  const students = await db.student.findMany({
    where: { id: { in: studentIds } },
    select: { id: true, admissionNo: true, rollNo: true, firstName: true, lastName: true },
  });
  const byId = new Map(students.map((s) => [s.id, s]));

  const total = activity.totalMarks || 100;
  const rows = entries
    .map((e) => {
      const stu = byId.get(e.studentId);
      const pct = e.marksObtained != null ? (e.marksObtained / total) * 100 : null;
      const passed = e.status === "PRESENT" && e.marksObtained != null && e.marksObtained >= activity.passMarks;
      return {
        id: e.id,
        studentId: e.studentId,
        admissionNo: stu?.admissionNo ?? "—",
        rollNo: stu?.rollNo ?? "—",
        name: `${stu?.firstName ?? ""} ${stu?.lastName ?? ""}`.trim() || "Unknown",
        status: e.status,
        marks: e.marksObtained,
        percent: pct,
        passed,
        remark: e.remark,
      };
    })
    .sort((a, b) => (b.marks ?? -1) - (a.marks ?? -1))
    .map((row, i) => ({ ...row, rank: row.marks != null ? i + 1 : null }));

  const totalCount = rows.length;
  const presentCount = rows.filter((r) => r.status === "PRESENT").length;
  const passedCount = rows.filter((r) => r.passed).length;
  const failedCount = presentCount - passedCount;
  const absentCount = rows.filter((r) => r.status === "ABSENT").length;
  const avg = presentCount
    ? rows
        .filter((r) => r.marks != null)
        .reduce((s, r) => s + (r.marks ?? 0), 0) / presentCount
    : 0;
  const passPct = presentCount ? (passedCount / presentCount) * 100 : 0;

  return {
    activity,
    rows,
    stats: {
      totalCount, presentCount, absentCount, passedCount, failedCount,
      avg, passPct,
      topMarks: rows[0]?.marks ?? 0,
    },
  };
}

export async function getStudentResults(studentId: string, academicYearId?: string) {
  const entries = await db.markEntry.findMany({
    where: {
      studentId,
      ...(academicYearId
        ? { examActivity: { academicYearId } }
        : {}),
    },
    include: {
      examActivity: {
        include: { typeOfExam: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const grades: GradeRow[] = defaultGrades();
  return entries.map((e) => {
    const total = e.examActivity.totalMarks || 100;
    const pct = e.marksObtained != null ? (e.marksObtained / total) * 100 : 0;
    const grade = pickGrade(pct, grades);
    const passed = e.status === "PRESENT" && e.marksObtained != null && e.marksObtained >= e.examActivity.passMarks;
    return { entry: e, pct, grade, passed, total };
  });
}

export async function resultAnalysis(params: { classId?: string; sectionId?: string } = {}) {
  const activities = await db.examActivity.findMany({
    where: {
      ...(params.classId ? { classId: params.classId } : {}),
      ...(params.sectionId ? { sectionId: params.sectionId } : {}),
    },
    include: { _count: { select: { marks: true } } },
    orderBy: { examDate: "desc" },
    take: 200,
  });

  const allEntries = await db.markEntry.findMany({
    where: {
      examActivity: {
        ...(params.classId ? { classId: params.classId } : {}),
        ...(params.sectionId ? { sectionId: params.sectionId } : {}),
      },
    },
    // Include id so by-activity bucketing is FK-based — two activities with
    // the same display name would otherwise collapse into one row.
    include: { examActivity: { select: { id: true, totalMarks: true, passMarks: true, name: true } } },
    take: 2000,
  });

  const total = allEntries.length;
  const present = allEntries.filter((e) => e.status === "PRESENT").length;
  const passed = allEntries.filter((e) => e.status === "PRESENT" && e.marksObtained != null && e.marksObtained >= e.examActivity.passMarks).length;
  const absent = allEntries.filter((e) => e.status === "ABSENT").length;
  const passPct = present ? (passed / present) * 100 : 0;
  const avgPct = present
    ? allEntries
        .filter((e) => e.status === "PRESENT" && e.marksObtained != null)
        .reduce((s, e) => s + ((e.marksObtained! / e.examActivity.totalMarks) * 100), 0) / present
    : 0;

  // grade distribution
  const grades = defaultGrades();
  const dist: Record<string, number> = Object.fromEntries(grades.map((g) => [g.grade, 0]));
  for (const e of allEntries) {
    if (e.status !== "PRESENT" || e.marksObtained == null) continue;
    const pct = (e.marksObtained / e.examActivity.totalMarks) * 100;
    const g = pickGrade(pct, grades);
    dist[g.grade] = (dist[g.grade] ?? 0) + 1;
  }

  // By-activity rollup keyed on examActivityId (stable identifier).
  // Bucketing by name was fragile — same-named activities across classes /
  // years silently merged. One pass O(N) bucket → constant-time lookup.
  const entriesByActivity = new Map<string, typeof allEntries>();
  for (const e of allEntries) {
    const list = entriesByActivity.get(e.examActivityId) ?? [];
    list.push(e);
    entriesByActivity.set(e.examActivityId, list);
  }
  const byActivity = activities.map((a) => {
    const rel = entriesByActivity.get(a.id) ?? [];
    const p = rel.filter((r) => r.status === "PRESENT").length;
    const ps = rel.filter(
      (r) => r.status === "PRESENT" && r.marksObtained != null && r.marksObtained >= a.passMarks,
    ).length;
    return {
      id: a.id,
      name: a.name,
      total: rel.length,
      passed: ps,
      passPct: p ? (ps / p) * 100 : 0,
    };
  });

  return {
    total, present, passed, absent, passPct, avgPct,
    gradeDistribution: dist,
    byActivity,
  };
}
