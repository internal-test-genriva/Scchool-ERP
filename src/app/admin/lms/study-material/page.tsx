import Link from "next/link";
import {
  LibraryIcon, FileTextIcon, DownloadIcon, ExternalLinkIcon, PlusIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { listStudyMaterials, materialStats, materialKinds } from "@/server/study-material/service";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { MaterialForm } from "./material-form";
import { MaterialRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; kind?: string; subjectId?: string };

export default async function StudyMaterialPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const kind = (materialKinds as readonly string[]).includes(sp.kind ?? "")
    ? (sp.kind as (typeof materialKinds)[number])
    : undefined;

  const [rows, stats, subjects, classes] = await Promise.all([
    listStudyMaterials({ q: sp.q, kind, subjectId: sp.subjectId }),
    materialStats(),
    db.subject.findMany({ orderBy: { name: "asc" } }),
    db.class.findMany({ orderBy: { rank: "asc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Study Material"
        description="Notes, slides, reference books and worksheets — organized by subject and class."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/lms/study-material", label: "LMS" },
          { label: "Study Material" },
        ]}
        actions={
          <MaterialForm
            subjects={subjects}
            classes={classes}
            trigger={<Button><PlusIcon className="size-4" />Upload material</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total" value={stats.total} icon={LibraryIcon} />
        <StatCard label="Published" value={stats.published} icon={FileTextIcon} />
        <StatCard label="Drafts" value={stats.drafts} icon={FileTextIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search title, description, tags" />
        <FilterSelect
          param="kind"
          placeholder="All kinds"
          options={materialKinds.map((k) => ({ value: k, label: k }))}
        />
        <FilterSelect
          param="subjectId"
          placeholder="All subjects"
          options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={LibraryIcon}
          title="No study material yet"
          description="Upload your first PDF / slides / notes for any class or subject."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((m) => {
            const subj = subjects.find((s) => s.id === m.subjectId);
            const cls = classes.find((c) => c.id === m.classId);
            return (
              <Card key={m.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0a0a0a]">{m.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6e655c]">
                        <Badge variant="secondary" className="text-[10px]">{m.kind}</Badge>
                        {m.status === "PUBLISHED" ? (
                          <Badge className="text-[10px]">Published</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">Draft</Badge>
                        )}
                      </p>
                    </div>
                    <MaterialRowActions material={m} subjects={subjects} classes={classes} />
                  </div>
                  {m.description ? (
                    <p className="line-clamp-2 text-xs text-[#6e655c]">{m.description}</p>
                  ) : null}
                  <div className="flex items-center justify-between text-[11px] text-[#6e655c]">
                    <span>
                      {subj?.name ?? "—"}{cls ? ` · ${cls.name}` : ""}
                    </span>
                    <span>{formatDate(m.createdAt)}</span>
                  </div>
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link href={m.url} target="_blank" rel="noreferrer">
                      <ExternalLinkIcon className="size-3.5" /> Open
                      {m.downloads > 0 ? (
                        <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-[#6e655c]">
                          <DownloadIcon className="size-3" />
                          {m.downloads}
                        </span>
                      ) : null}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
