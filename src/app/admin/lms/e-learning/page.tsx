import Link from "next/link";
import {
  PlayIcon, BookOpenIcon, ArchiveIcon, FileTextIcon, PlusIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { listCourses, courseStats } from "@/server/e-learning/service";
import { db } from "@/lib/db";
import { CourseForm } from "./course-form";

export const dynamic = "force-dynamic";

export default async function ELearningPage() {
  const [rows, stats, subjects, classes, staff] = await Promise.all([
    listCourses(),
    courseStats(),
    db.subject.findMany({ orderBy: { name: "asc" } }),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="E-Learning"
        description="Video courses & lessons — for self-paced learning."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/lms/e-learning", label: "LMS" },
          { label: "E-Learning" },
        ]}
        actions={
          <CourseForm
            subjects={subjects}
            classes={classes}
            staff={staff}
            trigger={<Button><PlusIcon className="size-4" />New course</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total courses" value={stats.total} icon={BookOpenIcon} />
        <StatCard label="Published" value={stats.published} icon={PlayIcon} />
        <StatCard label="Drafts" value={stats.drafts} icon={FileTextIcon} />
        <StatCard label="Archived" value={stats.archived} icon={ArchiveIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={PlayIcon}
          title="No courses yet"
          description="Create your first course — bundle videos, articles and quizzes."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((c) => {
            const subj = subjects.find((s) => s.id === c.subjectId);
            const cls = classes.find((k) => k.id === c.classId);
            return (
              <Link key={c.id} href={`/admin/lms/e-learning/${c.id}`}>
                <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
                  {c.thumbnailUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={c.thumbnailUrl} alt="" className="aspect-video w-full object-cover" />
                  ) : (
                    <div className="flex aspect-video items-center justify-center bg-[#f4f0ea]">
                      <PlayIcon className="size-10 text-[#9c948a]" />
                    </div>
                  )}
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0a0a0a]">{c.title}</p>
                      {c.status === "PUBLISHED" ? <Badge>Live</Badge>
                        : c.status === "DRAFT" ? <Badge variant="secondary">Draft</Badge>
                        : <Badge variant="outline">Archived</Badge>}
                    </div>
                    <p className="line-clamp-2 text-xs text-[#6e655c]">{c.description ?? "—"}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6e655c]">
                      <span>{c._count.lessons} lesson{c._count.lessons === 1 ? "" : "s"}</span>
                      {c.durationMin > 0 ? <span>· {c.durationMin} min</span> : null}
                      {subj ? <span>· {subj.name}</span> : null}
                      {cls ? <span>· {cls.name}</span> : null}
                      {c.level ? <Badge variant="secondary" className="text-[10px]">{c.level}</Badge> : null}
                    </div>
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
