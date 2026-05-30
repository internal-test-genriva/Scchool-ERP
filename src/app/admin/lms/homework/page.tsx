import {
  BookMarkedIcon, ClockIcon, CheckCircleIcon, FileTextIcon, AlertCircleIcon, PlusIcon, PaperclipIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { listHomework, homeworkStats, homeworkStatuses } from "@/server/homework/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { HomeworkForm } from "./homework-form";
import { HomeworkRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; sectionId?: string; status?: string };

export default async function HomeworkPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const status = (homeworkStatuses as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as (typeof homeworkStatuses)[number])
    : undefined;

  const activeYear = await getActiveAcademicYear();
  const [rows, stats, sections, subjects] = await Promise.all([
    listHomework({ q: sp.q, sectionId: sp.sectionId, status }),
    homeworkStats(),
    activeYear ? listSectionsBriefForYear(activeYear.id) : Promise.resolve([]),
    db.subject.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Homework"
        description="Assignments per section with due date, attachments and submission tracking."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/lms/homework", label: "LMS" },
          { label: "Homework" },
        ]}
        actions={
          <HomeworkForm
            sections={sections}
            subjects={subjects}
            trigger={<Button><PlusIcon className="size-4" />New homework</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon={BookMarkedIcon} />
        <StatCard label="Published" value={stats.published} icon={CheckCircleIcon} />
        <StatCard label="Drafts" value={stats.drafts} icon={FileTextIcon} />
        <StatCard label="Closed" value={stats.closed} icon={ClockIcon} />
        <StatCard label="Due this week" value={stats.dueSoon} icon={AlertCircleIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search title or description" />
        <FilterSelect
          param="sectionId"
          placeholder="All sections"
          options={sections.map((s) => ({ value: s.id, label: s.label }))}
        />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={homeworkStatuses.map((s) => ({ value: s, label: s }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={BookMarkedIcon}
          title="No homework yet"
          description="Click New homework to assign an exercise to a section."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((h) => {
            const subj = subjects.find((s) => s.id === h.subjectId);
            const sec = sections.find((s) => s.id === h.sectionId);
            const overdue = new Date(h.dueDate).getTime() < Date.now() && h.status !== "CLOSED";
            return (
              <Card key={h.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#0a0a0a]">{h.title}</p>
                        {h.status === "PUBLISHED" ? <Badge>Published</Badge>
                          : h.status === "DRAFT" ? <Badge variant="secondary">Draft</Badge>
                          : <Badge variant="outline">Closed</Badge>}
                        {overdue ? <Badge variant="destructive">Overdue</Badge> : null}
                      </div>
                      <p className="mt-1 text-xs text-[#6e655c]">
                        {sec?.label ?? h.sectionId}
                        {subj ? ` · ${subj.name}` : ""}
                        {" · "}Due {formatDate(h.dueDate)}
                        {" · "}{h.maxScore} pts
                        {" · "}{h._count.submissions} submission{h._count.submissions === 1 ? "" : "s"}
                      </p>
                    </div>
                    <HomeworkRowActions
                      homework={{
                        id: h.id,
                        title: h.title,
                        description: h.description,
                        instructions: h.instructions,
                        sectionId: h.sectionId,
                        subjectId: h.subjectId,
                        dueDate: h.dueDate,
                        maxScore: h.maxScore,
                        attachmentUrl: h.attachmentUrl,
                        allowLateSubmission: h.allowLateSubmission,
                        status: h.status,
                      }}
                      sections={sections}
                      subjects={subjects}
                    />
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-[#3a3530]">{h.description}</p>
                  {h.attachmentUrl ? (
                    <Button asChild size="sm" variant="outline">
                      <a href={h.attachmentUrl} target="_blank" rel="noreferrer">
                        <PaperclipIcon className="size-3.5" /> Attachment
                      </a>
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
