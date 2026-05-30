import Link from "next/link";
import { ScrollTextIcon, CheckCircleIcon, FileTextIcon, BookOpenIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ProgressRing } from "@/components/charts/progress-ring";
import { listSyllabi, syllabusStats } from "@/server/syllabus/service";
import { db } from "@/lib/db";
import { SyllabusForm } from "./syllabus-form";

export const dynamic = "force-dynamic";

export default async function SyllabusListPage() {
  const [rows, stats, classes, subjects, years] = await Promise.all([
    listSyllabi(),
    syllabusStats(),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    db.subject.findMany({ orderBy: { name: "asc" } }),
    db.academicYear.findMany({ orderBy: { name: "desc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Syllabus"
        description="Per class + subject syllabus with chapters + completion tracking."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/exam/syllabus", label: "Exam" },
          { label: "Syllabus" },
        ]}
        actions={
          <SyllabusForm
            classes={classes}
            subjects={subjects}
            years={years}
            trigger={<Button><ScrollTextIcon className="size-4" />New syllabus</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total" value={stats.total} icon={ScrollTextIcon} />
        <StatCard label="Published" value={stats.published} icon={CheckCircleIcon} />
        <StatCard label="Drafts" value={stats.drafts} icon={FileTextIcon} />
        <StatCard
          label="Coverage"
          value={`${stats.completionPct}%`}
          hint={`${stats.completedChapters}/${stats.totalChapters} chapters`}
          icon={BookOpenIcon}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ScrollTextIcon}
          title="No syllabi yet"
          description="Create one per class + subject combo, then add chapters."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((s) => {
            const cls = classes.find((c) => c.id === s.classId);
            const sub = subjects.find((x) => x.id === s.subjectId);
            const yr = years.find((y) => y.id === s.academicYearId);
            return (
              <Link key={s.id} href={`/admin/exam/syllabus/${s.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0a0a0a]">{s.title}</p>
                        <p className="text-xs text-[#6e655c]">
                          {cls?.name ?? "—"} · {sub?.name ?? "—"}
                          {yr ? ` · ${yr.name}` : ""}
                        </p>
                      </div>
                      {s.status === "PUBLISHED" ? <Badge>Published</Badge>
                        : s.status === "DRAFT" ? <Badge variant="secondary">Draft</Badge>
                        : <Badge variant="outline">Archived</Badge>}
                    </div>
                    {s.description ? (
                      <p className="line-clamp-2 text-xs text-[#6e655c]">{s.description}</p>
                    ) : null}
                    <p className="text-[11px] text-[#6e655c]">
                      {s._count.chapters} chapter{s._count.chapters === 1 ? "" : "s"}
                    </p>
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
