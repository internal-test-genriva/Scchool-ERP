import { ClipboardListIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { MonthCalendar } from "@/components/month-calendar";
import { requireRole } from "@/server/auth/guard";
import {
  getStudentAttendanceRange,
  getStudentByUserId,
  summariseRange,
} from "@/server/attendance/service";

export const dynamic = "force-dynamic";

type Search = { month?: string }; // YYYY-MM

export default async function StudentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const session = await requireRole(["STUDENT"]);
  const student = await getStudentByUserId(session.user.id);

  if (!student) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My attendance"
          crumbs={[{ href: "/student", label: "Student" }, { label: "Attendance" }]}
        />
        <EmptyState
          icon={ClipboardListIcon}
          title="No student profile linked"
          description="Your user account isn't linked to a student record. Ask admin."
        />
      </div>
    );
  }

  const today = new Date();
  const monthStr =
    sp.month && /^\d{4}-\d{2}$/.test(sp.month)
      ? sp.month
      : `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}`;

  const [yearStr, mZero] = monthStr.split("-");
  const year = Number(yearStr);
  const monthZero = Number(mZero) - 1;

  const monthStart = new Date(Date.UTC(year, monthZero, 1));
  const monthEnd = new Date(Date.UTC(year, monthZero + 1, 0));

  const rows = await getStudentAttendanceRange(student.id, monthStart, monthEnd);
  const summary = summariseRange(rows);

  const byDate: Record<string, "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"> = {};
  for (const r of rows) {
    const iso = new Date(r.date).toISOString().slice(0, 10);
    byDate[iso] = r.status;
  }

  const monthLabel = new Date(year, monthZero, 1).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My attendance"
        description={`${monthLabel} · ${student.admissionNo}`}
        crumbs={[{ href: "/student", label: "Student" }, { label: "Attendance" }]}
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Present</p>
            <p className="mt-1 text-2xl font-semibold">{summary.present}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Absent</p>
            <p className="mt-1 text-2xl font-semibold">{summary.absent}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Late</p>
            <p className="mt-1 text-2xl font-semibold">{summary.late}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Excused</p>
            <p className="mt-1 text-2xl font-semibold">{summary.excused}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              This month
            </p>
            <p className="mt-1 text-2xl font-semibold">
              {summary.pct === null ? "—" : `${summary.pct}%`}
            </p>
          </CardContent>
        </Card>
      </div>

      <MonthCalendar year={year} monthZero={monthZero} byDate={byDate} />
    </div>
  );
}
