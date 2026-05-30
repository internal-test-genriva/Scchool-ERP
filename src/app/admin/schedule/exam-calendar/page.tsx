import Link from "next/link";
import { CalendarRangeIcon, BarChart3Icon, CheckCircleIcon, ClockIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { ScheduleCalendar } from "@/components/schedule-calendar";
import { MonthJump } from "@/components/month-jump";
import { db } from "@/lib/db";
import { examActivityStats } from "@/server/exam-activity/service";

export const dynamic = "force-dynamic";

const statusColor: Record<string, string> = {
  SCHEDULED: "#0ea5e9",
  ONGOING: "#f59e0b",
  COMPLETED: "#10b981",
  RESULT_PUBLISHED: "#8b5cf6",
  CANCELLED: "#f43f5e",
};

export default async function ExamCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const sp = await searchParams;
  const now = new Date();
  const year = Number(sp.year ?? now.getFullYear());
  const month = Number(sp.month ?? now.getMonth() + 1);
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);

  const [stats, monthRows, upcoming] = await Promise.all([
    examActivityStats(),
    db.examActivity.findMany({
      where: { examDate: { gte: monthStart, lte: monthEnd } },
      include: { typeOfExam: { select: { name: true } } },
      orderBy: { examDate: "asc" },
    }),
    db.examActivity.findMany({
      where: { examDate: { gte: now }, status: { in: ["SCHEDULED", "ONGOING"] } },
      include: { typeOfExam: { select: { name: true } } },
      orderBy: { examDate: "asc" },
      take: 12,
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Exam Calendar"
        description="Read-only calendar view of all exam activities."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/schedule/event", label: "Schedule" }, { label: "Exam Calendar" }]}
        actions={
          <>
            <Badge variant="outline">●</Badge>
            <Link href="/admin/result/exam-activity">
              <Button><PlusIcon className="size-4" />Add exam activity</Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total"          value={stats.total}      icon={BarChart3Icon} />
        <StatCard label="Scheduled"      value={stats.scheduled}  icon={CalendarRangeIcon} />
        <StatCard label="Completed"      value={stats.completed}  icon={CheckCircleIcon} />
        <StatCard label="Upcoming (7d)"  value={stats.upcoming}   icon={ClockIcon} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#0a0a0a]">Month view</h2>
        <MonthJump year={year} month={month} basePath="/admin/schedule/exam-calendar" />
      </div>

      <ScheduleCalendar
        year={year}
        month={month}
        items={monthRows.map((e) => ({
          id: e.id, title: e.name, startDate: e.examDate,
          colorHex: statusColor[e.status] ?? "#E85002",
        }))}
        accent="#0ea5e9"
      />

      <h2 className="mt-4 text-sm font-semibold text-[#0a0a0a]">Upcoming exams</h2>

      {upcoming.length === 0 ? (
        <EmptyState
          icon={CalendarRangeIcon}
          title="No upcoming exams"
          description="Schedule exam activities under Result → Exam Activity to see them here."
        />
      ) : (
        <div className="space-y-2">
          {upcoming.map((e) => (
            <div key={e.id} className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-3">
              <div className="size-2.5 shrink-0 rounded-full" style={{ background: statusColor[e.status] }} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{e.name}</p>
                <p className="text-xs text-[#6e655c]">
                  {e.typeOfExam.name} · {e.examDate.toLocaleDateString()}
                  {e.startTime ? ` · ${e.startTime}-${e.endTime ?? ""}` : ""}
                  {e.room ? ` · ${e.room}` : ""}
                </p>
              </div>
              <Badge variant="outline" className="font-mono">{e.totalMarks}/{e.passMarks}</Badge>
              <Badge variant="outline">{e.status.replaceAll("_", " ")}</Badge>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
