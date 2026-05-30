import { notFound } from "next/navigation";
import { PlayIcon, FileTextIcon, BookOpenIcon, ExternalLinkIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { getCourse } from "@/server/e-learning/service";
import { CourseForm } from "../course-form";
import { LessonForm } from "./lesson-form";
import { LessonRowActions } from "./lesson-row-actions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function fmtDuration(sec: number) {
  if (!sec) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default async function CourseDetailPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [course, subjects, classes, staff] = await Promise.all([
    getCourse(id),
    db.subject.findMany({ orderBy: { name: "asc" } }),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);
  if (!course) notFound();

  return (
    <>
      <PageHeader
        title={course.title}
        description={course.description ?? "Self-paced course"}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/lms/e-learning", label: "LMS" },
          { href: "/admin/lms/e-learning", label: "E-Learning" },
          { label: course.title },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <LessonForm courseId={course.id} trigger={<Button>+ Add lesson</Button>} />
            <CourseForm
              course={course}
              subjects={subjects}
              classes={classes}
              staff={staff}
              trigger={<Button variant="outline">Edit course</Button>}
            />
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {course.status === "PUBLISHED" ? <Badge>Published</Badge> : course.status === "ARCHIVED" ? <Badge variant="outline">Archived</Badge> : <Badge variant="secondary">Draft</Badge>}
        <Badge variant="secondary">{course.lessons.length} lesson{course.lessons.length === 1 ? "" : "s"}</Badge>
        {course.durationMin > 0 ? <Badge variant="secondary">{course.durationMin} min total</Badge> : null}
        {course.level ? <Badge variant="secondary">{course.level}</Badge> : null}
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Lessons</h2>
        {course.lessons.length === 0 ? (
          <EmptyState
            icon={BookOpenIcon}
            title="No lessons yet"
            description="Add your first video or article lesson."
          />
        ) : (
          <div className="space-y-2">
            {course.lessons.map((l, i) => (
              <Card key={l.id}>
                <CardContent className="flex flex-wrap items-center gap-3 p-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fff4ec] text-brand-600 ring-1 ring-brand-100 tabular-nums text-xs font-semibold">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{l.title}</p>
                      <Badge variant="secondary" className="text-[10px]">{l.kind}</Badge>
                      {l.isPreview ? <Badge className="text-[10px]">Preview</Badge> : null}
                    </div>
                    <p className="text-[11px] text-[#6e655c]">{fmtDuration(l.durationSec)}</p>
                  </div>
                  {l.videoUrl ? (
                    <Button asChild size="sm" variant="outline">
                      <a href={l.videoUrl} target="_blank" rel="noreferrer">
                        <PlayIcon className="size-3.5" /> Play
                      </a>
                    </Button>
                  ) : l.attachmentUrl ? (
                    <Button asChild size="sm" variant="outline">
                      <a href={l.attachmentUrl} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon className="size-3.5" /> Open
                      </a>
                    </Button>
                  ) : l.contentMd ? (
                    <Button asChild size="sm" variant="outline">
                      <a href="#">
                        <FileTextIcon className="size-3.5" /> Read
                      </a>
                    </Button>
                  ) : null}
                  <LessonRowActions id={l.id} courseId={course.id} />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
