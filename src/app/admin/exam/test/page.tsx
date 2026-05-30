import Link from "next/link";
import {
  ListChecksIcon, ClockIcon, CalendarIcon, CheckCircleIcon, FileTextIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { listTests, testStats, testStatuses, testKinds } from "@/server/test/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { TestForm } from "./test-form";

export const dynamic = "force-dynamic";

type Search = { q?: string; status?: string; kind?: string };

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "secondary",
  SCHEDULED: "outline",
  PUBLISHED: "default",
  IN_PROGRESS: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
};

export default async function TestPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const status = (testStatuses as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as (typeof testStatuses)[number])
    : undefined;
  const kind = (testKinds as readonly string[]).includes(sp.kind ?? "")
    ? (sp.kind as (typeof testKinds)[number])
    : undefined;

  const activeYear = await getActiveAcademicYear();
  const [rows, stats, sections, classes, subjects] = await Promise.all([
    listTests({ q: sp.q, status, kind }),
    testStats(),
    activeYear ? listSectionsBriefForYear(activeYear.id) : Promise.resolve([]),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    db.subject.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Test"
        description="Compose tests from the question bank. Schedule, publish, grade — all from here."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/exam/test", label: "Exam" },
          { label: "Test" },
        ]}
        actions={
          <TestForm
            classes={classes}
            sections={sections}
            subjects={subjects}
            trigger={<Button><ListChecksIcon className="size-4" />New test</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon={ListChecksIcon} />
        <StatCard label="Drafts" value={stats.drafts} icon={FileTextIcon} />
        <StatCard label="Published" value={stats.published} icon={CheckCircleIcon} />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircleIcon} />
        <StatCard label="Upcoming (7d)" value={stats.upcoming} icon={CalendarIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search test title" />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={testStatuses.map((s) => ({ value: s, label: s.replace("_", " ") }))}
        />
        <FilterSelect
          param="kind"
          placeholder="All kinds"
          options={testKinds.map((k) => ({ value: k, label: k.replace("_", " ") }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ListChecksIcon}
          title="No tests yet"
          description="Create a test, then add questions from the question bank."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((t) => {
            const sec = sections.find((s) => s.id === t.sectionId);
            const cls = classes.find((c) => c.id === t.classId);
            const sub = subjects.find((s) => s.id === t.subjectId);
            return (
              <Link key={t.id} href={`/admin/exam/test/${t.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0a0a0a]">{t.title}</p>
                        <p className="text-xs text-[#6e655c]">
                          {sec?.label ?? cls?.name ?? "—"}
                          {sub ? ` · ${sub.name}` : ""}
                        </p>
                      </div>
                      <Badge variant={STATUS_VARIANT[t.status]} className="text-[10px]">{t.status.replace("_", " ")}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6e655c]">
                      <Badge variant="secondary" className="text-[10px]">{t.kind.replace("_", " ")}</Badge>
                      <span className="inline-flex items-center gap-1"><ClockIcon className="size-3" />{t.durationMin} min</span>
                      <span>· {t.totalMarks} marks</span>
                      <span>· {t._count.questions} Q</span>
                    </div>
                    {t.scheduledAt ? (
                      <p className="text-[11px] tabular-nums text-[#3a3530]">🗓 {formatDateTime(t.scheduledAt)}</p>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
