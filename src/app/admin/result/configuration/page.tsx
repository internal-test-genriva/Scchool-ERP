import { SlidersHorizontalIcon, BookOpenIcon, CalendarIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { db } from "@/lib/db";
import { listResultConfigs } from "@/server/result-config/service";
import { ConfigForm } from "./config-form";
import { ConfigRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

function parseGrades(j: string): { grade: string; minPercent: number; maxPercent: number; gpa: number; remarks?: string }[] {
  try { return JSON.parse(j); } catch { return []; }
}

export default async function ConfigurationPage() {
  const [rows, classes, years] = await Promise.all([
    listResultConfigs(),
    db.class.findMany({ orderBy: { rank: "asc" }, select: { id: true, name: true } }),
    db.academicYear.findMany({ orderBy: { name: "desc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Result Configuration"
        description="Grade schemes, pass rules, and report templates per class + year."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Configuration" }]}
        actions={
          <ConfigForm classes={classes} years={years} trigger={<Button><SlidersHorizontalIcon className="size-4" />New configuration</Button>} />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Configurations" value={rows.length}                                  icon={SlidersHorizontalIcon} />
        <StatCard label="Class-specific" value={rows.filter((r) => r.classId).length}         icon={BookOpenIcon} />
        <StatCard label="Year-specific"  value={rows.filter((r) => r.academicYearId).length}  icon={CalendarIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontalIcon}
          title="No configurations yet"
          description="Define a grade scheme — defaults A+ … E are pre-filled."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((c) => {
            const cls = classes.find((cl) => cl.id === c.classId);
            const yr = years.find((y) => y.id === c.academicYearId);
            const grades = parseGrades(c.gradesJson);
            return (
              <Card key={c.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0a0a0a]">{c.name}</p>
                      <p className="text-xs text-[#6e655c]">
                        {cls?.name ?? "All classes"}{yr ? ` · ${yr.name}` : ""}
                      </p>
                    </div>
                    <ConfigRowActions
                      row={{
                        id: c.id, name: c.name, classId: c.classId, academicYearId: c.academicYearId,
                        gradesJson: c.gradesJson, passingPercent: c.passingPercent,
                        showInternal: c.showInternal, showRank: c.showRank, showGPA: c.showGPA,
                        reportTemplate: c.reportTemplate,
                      }}
                      classes={classes} years={years}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline">Pass {c.passingPercent}%</Badge>
                    <Badge variant="outline">{c.reportTemplate}</Badge>
                    {c.showRank ? <Badge variant="outline">Rank</Badge> : null}
                    {c.showGPA ? <Badge variant="outline">GPA</Badge> : null}
                    {c.showInternal ? <Badge variant="outline">Internal</Badge> : null}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {grades.slice(0, 8).map((g) => (
                      <span key={g.grade} className="rounded-md bg-black/[.04] px-2 py-1 text-[11px] font-mono">
                        <strong>{g.grade}</strong>
                        <span className="ml-1 text-[#6e655c]">{g.minPercent}-{g.maxPercent}</span>
                      </span>
                    ))}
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
