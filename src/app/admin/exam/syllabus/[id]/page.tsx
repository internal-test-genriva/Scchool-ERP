import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckIcon, BookOpenIcon, ClockIcon, PaperclipIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ProgressRing } from "@/components/charts/progress-ring";
import { getSyllabus } from "@/server/syllabus/service";
import { db } from "@/lib/db";
import { ChapterForm } from "./chapter-form";
import { ChapterRowActions } from "./chapter-row-actions";
import { ToggleChapterButton } from "./toggle-chapter";
import { SyllabusForm } from "../syllabus-form";

export const dynamic = "force-dynamic";

export default async function SyllabusDetailPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [syllabus, classes, subjects, years] = await Promise.all([
    getSyllabus(id),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    db.subject.findMany({ orderBy: { name: "asc" } }),
    db.academicYear.findMany({ orderBy: { name: "desc" } }),
  ]);
  if (!syllabus) notFound();

  const cls = classes.find((c) => c.id === syllabus.classId);
  const sub = subjects.find((s) => s.id === syllabus.subjectId);
  const yr = years.find((y) => y.id === syllabus.academicYearId);
  const totalHours = syllabus.chapters.reduce((t, c) => t + c.estHours, 0);
  const completed = syllabus.chapters.filter((c) => c.isCompleted).length;
  const pct = syllabus.chapters.length > 0
    ? Math.round((completed / syllabus.chapters.length) * 100)
    : 0;

  return (
    <>
      <PageHeader
        title={syllabus.title}
        description={`${cls?.name ?? "—"} · ${sub?.name ?? "—"}${yr ? ` · ${yr.name}` : ""}`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/exam/syllabus", label: "Syllabus" },
          { label: syllabus.title },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <ChapterForm
              syllabusId={syllabus.id}
              trigger={<Button>+ Add chapter</Button>}
            />
            <SyllabusForm
              syllabus={syllabus}
              classes={classes}
              subjects={subjects}
              years={years}
              trigger={<Button variant="outline">Edit syllabus</Button>}
            />
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-6 p-4">
          <ProgressRing value={completed} max={Math.max(1, syllabus.chapters.length)} size={72} thickness={8} color="#e85002" label="completed" />
          <div className="flex-1 space-y-1">
            <p className="font-display text-xl font-semibold">{pct}% covered</p>
            <p className="text-xs text-[#6e655c]">
              {completed} of {syllabus.chapters.length} chapters · {totalHours}h estimated
            </p>
          </div>
          {syllabus.attachmentUrl ? (
            <Button asChild variant="outline" size="sm">
              <Link href={syllabus.attachmentUrl} target="_blank" rel="noreferrer">
                <PaperclipIcon className="size-3.5" /> Full PDF
              </Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {syllabus.chapters.length === 0 ? (
        <EmptyState
          icon={BookOpenIcon}
          title="No chapters yet"
          description="Add your first chapter — title, topics, estimated hours."
        />
      ) : (
        <div className="space-y-2">
          {syllabus.chapters.map((c, i) => (
            <Card key={c.id} className={c.isCompleted ? "opacity-90" : ""}>
              <CardContent className="flex flex-wrap items-start gap-3 p-4">
                <ToggleChapterButton id={c.id} syllabusId={syllabus.id} completed={c.isCompleted} />
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f4f0ea] text-[#6e655c] text-xs font-semibold tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-sm font-semibold ${c.isCompleted ? "text-[#6e655c] line-through" : "text-[#0a0a0a]"}`}>
                      {c.title}
                    </p>
                    {c.estHours > 0 ? (
                      <Badge variant="outline" className="gap-1 text-[10px]">
                        <ClockIcon className="size-3" /> {c.estHours}h
                      </Badge>
                    ) : null}
                    {c.isCompleted ? (
                      <Badge className="gap-1 text-[10px]">
                        <CheckIcon className="size-3" /> Done
                      </Badge>
                    ) : null}
                  </div>
                  {c.description ? (
                    <p className="mt-1 text-xs text-[#6e655c]">{c.description}</p>
                  ) : null}
                  {c.topics ? (
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-[#3a3530]">
                      {c.topics.split("\n").filter(Boolean).map((t, ti) => (
                        <li key={ti}>{t.trim()}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <ChapterRowActions
                  chapter={{
                    id: c.id,
                    syllabusId: syllabus.id,
                    title: c.title,
                    description: c.description,
                    sortOrder: c.sortOrder,
                    estHours: c.estHours,
                    topics: c.topics,
                    isCompleted: c.isCompleted,
                  }}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
