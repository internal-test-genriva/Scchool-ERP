import { NotebookPenIcon, SendIcon, CheckCheckIcon, FileTextIcon, CalendarDaysIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { db } from "@/lib/db";
import { listWorkDiary, workDiaryStats } from "@/server/work-diary/service";
import { DiaryForm } from "./diary-form";
import { DiaryRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const statusStyle: Record<string, string> = {
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  SUBMITTED: "bg-sky-50 text-sky-700 border-sky-200",
  REVIEWED: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default async function WorkDiaryPage() {
  const [rows, stats, staff, classes, sections, subjects] = await Promise.all([
    listWorkDiary(),
    workDiaryStats(),
    db.staff.findMany({ where: { status: "ACTIVE" }, orderBy: { firstName: "asc" }, select: { id: true, firstName: true, lastName: true } }),
    db.class.findMany({ orderBy: { rank: "asc" }, select: { id: true, name: true } }),
    db.section.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, classId: true } }),
    db.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const teachers = staff.map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}` }));

  return (
    <>
      <PageHeader
        title="Work Diary"
        description="Daily teacher record: topic, homework, observations."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/schedule/event", label: "Schedule" }, { label: "Work Diary" }]}
        actions={
          <DiaryForm teachers={teachers} classes={classes} sections={sections} subjects={subjects}
            trigger={<Button><NotebookPenIcon className="size-4" />New entry</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total"      value={stats.total}      icon={NotebookPenIcon} />
        <StatCard label="Submitted"  value={stats.submitted}  icon={SendIcon} />
        <StatCard label="Reviewed"   value={stats.reviewed}   icon={CheckCheckIcon} />
        <StatCard label="Drafts"     value={stats.drafts}     icon={FileTextIcon} />
        <StatCard label="This month" value={stats.thisMonth}  icon={CalendarDaysIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={NotebookPenIcon}
          title="No diary entries yet"
          description="Teachers log daily topic + homework + observations here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((d) => {
            const teacher = teachers.find((t) => t.id === d.teacherId);
            const cls = classes.find((c) => c.id === d.classId);
            const sec = sections.find((s) => s.id === d.sectionId);
            const sub = subjects.find((s) => s.id === d.subjectId);
            return (
              <Card key={d.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#0a0a0a]">{teacher?.name ?? "—"}</p>
                      <p className="text-xs text-[#6e655c]">
                        {d.date.toLocaleDateString()}
                        {cls ? ` · ${cls.name}${sec ? `-${sec.name}` : ""}` : ""}
                        {sub ? ` · ${sub.name}` : ""}
                        {d.periodNumber != null ? ` · Period ${d.periodNumber}` : ""}
                      </p>
                    </div>
                    <DiaryRowActions
                      row={{
                        id: d.id, teacherId: d.teacherId,
                        date: d.date.toISOString().slice(0, 10),
                        classId: d.classId, sectionId: d.sectionId, subjectId: d.subjectId,
                        periodNumber: d.periodNumber, topicCovered: d.topicCovered,
                        homeworkGiven: d.homeworkGiven, observations: d.observations,
                        status: d.status, reviewNote: d.reviewNote,
                      }}
                      teachers={teachers} classes={classes} sections={sections} subjects={subjects}
                    />
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6e655c]">Topic</p>
                      <p className="line-clamp-3">{d.topicCovered}</p>
                    </div>
                    {d.homeworkGiven ? (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6e655c]">Homework</p>
                        <p className="line-clamp-2 text-xs">{d.homeworkGiven}</p>
                      </div>
                    ) : null}
                    {d.observations ? (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6e655c]">Observations</p>
                        <p className="line-clamp-2 text-xs italic text-[#6e655c]">{d.observations}</p>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between border-t border-black/[.04] pt-2">
                    <Badge variant="outline" className={statusStyle[d.status] ?? statusStyle.SUBMITTED}>
                      {d.status}
                    </Badge>
                    {d.reviewedAt ? (
                      <span className="text-[11px] text-[#6e655c]">Reviewed {d.reviewedAt.toLocaleDateString()}</span>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
