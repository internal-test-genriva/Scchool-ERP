import { BarChart3Icon, CalendarDaysIcon, CheckCircleIcon, ClockIcon, TrendingUpIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listExamActivities, examActivityStats } from "@/server/exam-activity/service";
import { listTypeOfExam } from "@/server/type-of-exam/service";
import { listExamPatterns } from "@/server/exam-pattern/service";
import { db } from "@/lib/db";
import { ActivityForm } from "./activity-form";
import { ActivityRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const statusStyle: Record<string, { variant: "default" | "secondary" | "outline"; tone: string }> = {
  SCHEDULED:        { variant: "secondary", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  ONGOING:          { variant: "default",   tone: "bg-amber-50 text-amber-700 border-amber-200" },
  COMPLETED:        { variant: "outline",   tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  RESULT_PUBLISHED: { variant: "default",   tone: "bg-violet-50 text-violet-700 border-violet-200" },
  CANCELLED:        { variant: "outline",   tone: "bg-rose-50 text-rose-700 border-rose-200" },
};

export default async function ExamActivityPage() {
  const [rows, stats, types, patterns, classes, sections, subjects, years] = await Promise.all([
    listExamActivities(),
    examActivityStats(),
    listTypeOfExam({ active: true }),
    listExamPatterns(),
    db.class.findMany({ orderBy: { rank: "asc" }, select: { id: true, name: true } }),
    db.section.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, classId: true } }),
    db.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.academicYear.findMany({ orderBy: { name: "desc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Exam Activity"
        description="Schedule individual exam papers. Mark entry happens per activity."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Exam Activity" }]}
        actions={
          <ActivityForm
            types={types.map((t) => ({ id: t.id, name: t.name }))}
            patterns={patterns.map((p) => ({ id: p.id, name: p.name }))}
            classes={classes} sections={sections} subjects={subjects} years={years}
            trigger={<Button><BarChart3Icon className="size-4" />New activity</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total"             value={stats.total}                         icon={BarChart3Icon} />
        <StatCard label="Scheduled"         value={stats.scheduled}                     icon={CalendarDaysIcon} />
        <StatCard label="Completed"         value={stats.completed}                     icon={CheckCircleIcon} />
        <StatCard label="Result published"  value={stats.published}                     icon={TrendingUpIcon} />
        <StatCard label="Upcoming (7d)"     value={stats.upcoming}                      icon={ClockIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={BarChart3Icon}
          title="No exam activities yet"
          description="Schedule one paper per (class + subject + date)."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Activity</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Class/Section</TableHead>
                <TableHead className="text-right">Marks</TableHead>
                <TableHead className="text-right">Entries</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => {
                const cls = classes.find((c) => c.id === a.classId);
                const sec = sections.find((s) => s.id === a.sectionId);
                const sub = subjects.find((s) => s.id === a.subjectId);
                const style = statusStyle[a.status] ?? statusStyle.SCHEDULED;
                return (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">
                      <div>{a.name}</div>
                      <div className="text-xs text-[#6e655c]">
                        {sub?.name ?? "—"}{a.room ? ` · ${a.room}` : ""}{a.startTime ? ` · ${a.startTime}-${a.endTime ?? ""}` : ""}
                      </div>
                    </TableCell>
                    <TableCell>{a.typeOfExam.name}</TableCell>
                    <TableCell className="text-xs">{new Date(a.examDate).toLocaleDateString()}</TableCell>
                    <TableCell className="text-xs">{cls?.name ?? "All"}{sec ? ` · ${sec.name}` : ""}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.totalMarks}/{a.passMarks}</TableCell>
                    <TableCell className="text-right tabular-nums">{a._count.marks}</TableCell>
                    <TableCell>
                      <Badge variant={style.variant} className={style.tone}>{a.status.replaceAll("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>
                      <ActivityRowActions
                        row={{
                          id: a.id, name: a.name, typeOfExamId: a.typeOfExamId,
                          classId: a.classId, sectionId: a.sectionId, subjectId: a.subjectId,
                          patternId: a.patternId, academicYearId: a.academicYearId,
                          examDate: a.examDate.toISOString().slice(0, 10),
                          startTime: a.startTime, endTime: a.endTime,
                          durationMin: a.durationMin, totalMarks: a.totalMarks, passMarks: a.passMarks,
                          room: a.room, instructions: a.instructions, status: a.status,
                        }}
                        types={types.map((t) => ({ id: t.id, name: t.name }))}
                        patterns={patterns.map((p) => ({ id: p.id, name: p.name }))}
                        classes={classes} sections={sections} subjects={subjects} years={years}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
