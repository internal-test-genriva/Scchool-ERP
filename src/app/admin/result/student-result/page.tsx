import { UserCheckIcon, AwardIcon, AlertTriangleIcon, BarChart3Icon, CalendarIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProgressRing } from "@/components/charts/progress-ring";
import { db } from "@/lib/db";
import { getStudentResults } from "@/server/result-view/service";
import { StudentPicker } from "./student-picker";

export const dynamic = "force-dynamic";

export default async function StudentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ studentId?: string }>;
}) {
  const sp = await searchParams;
  const studentId = sp.studentId;
  const students = await db.student.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ firstName: "asc" }],
    select: { id: true, admissionNo: true, firstName: true, lastName: true, rollNo: true, photoUrl: true },
    take: 500,
  });

  const student = studentId ? students.find((s) => s.id === studentId) : null;
  const results = studentId ? await getStudentResults(studentId) : [];

  const totalAttempts = results.length;
  const passed = results.filter((r) => r.passed).length;
  const absent = results.filter((r) => r.entry.status === "ABSENT").length;
  const avg = results.length
    ? results.reduce((sum, r) => sum + r.pct, 0) / results.length
    : 0;

  return (
    <>
      <PageHeader
        title="Student Result"
        description="Per-student transcript across all activities."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Student Result" }]}
      />

      <StudentPicker
        value={studentId}
        students={students.map((s) => ({
          id: s.id,
          label: `${s.firstName} ${s.lastName} · ${s.admissionNo}`,
        }))}
      />

      {!student ? (
        <EmptyState
          icon={UserCheckIcon}
          title="Pick a student above"
          description="Search by name or admission number."
        />
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              {student.photoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={student.photoUrl} alt="" className="size-16 rounded-full object-cover" />
              ) : (
                <div className="grid size-16 place-items-center rounded-full bg-[var(--brand-3,#fff1e6)] text-lg font-bold text-[var(--brand-11,#a83a02)]">
                  {student.firstName[0]}{student.lastName[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-display text-xl font-semibold">{student.firstName} {student.lastName}</p>
                <p className="text-sm text-[#6e655c]">{student.admissionNo} · Roll {student.rollNo ?? "—"}</p>
              </div>
              <div className="flex items-center gap-4">
                <ProgressRing value={Math.round(avg)} max={100} size={80} thickness={8} color="#10b981" label="avg" />
                <div className="text-right">
                  <p className="text-xs text-[#6e655c]">Total attempts</p>
                  <p className="font-display text-2xl font-semibold tabular-nums">{totalAttempts}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Total"   value={totalAttempts}    icon={BarChart3Icon} />
            <StatCard label="Passed"  value={passed}           icon={AwardIcon} />
            <StatCard label="Failed"  value={totalAttempts - passed - absent} icon={AlertTriangleIcon} />
            <StatCard label="Absent"  value={absent}           icon={CalendarIcon} />
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={UserCheckIcon}
              title="No marks recorded yet"
              description="Once marks are entered for this student, they'll appear here."
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Transcript</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Activity</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Marks</TableHead>
                      <TableHead className="text-right">%</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Result</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((r) => (
                      <TableRow key={r.entry.id}>
                        <TableCell className="font-medium">{r.entry.examActivity.name}</TableCell>
                        <TableCell className="text-xs">{r.entry.examActivity.typeOfExam.name}</TableCell>
                        <TableCell className="text-xs">{new Date(r.entry.examActivity.examDate).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {r.entry.marksObtained ?? "—"} / {r.total}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{r.pct.toFixed(1)}%</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">{r.grade.grade}</Badge>
                          <span className="ml-2 text-[11px] text-[#6e655c]">{r.grade.remarks}</span>
                        </TableCell>
                        <TableCell>
                          {r.entry.status === "ABSENT"
                            ? <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">Absent</Badge>
                            : r.passed
                            ? <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Pass</Badge>
                            : <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">Fail</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </>
  );
}
