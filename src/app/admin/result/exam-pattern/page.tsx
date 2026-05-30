import { LayersIcon, LinkIcon, CircleDashedIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { listExamPatterns, examPatternStats } from "@/server/exam-pattern/service";
import { PatternForm } from "./pattern-form";
import { PatternRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function ExamPatternPage() {
  const [rows, stats] = await Promise.all([listExamPatterns(), examPatternStats()]);

  return (
    <>
      <PageHeader
        title="Exam Pattern"
        description="Templates for theory / practical / internal mark splits."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Exam Pattern" }]}
        actions={<PatternForm trigger={<Button><LayersIcon className="size-4" />New pattern</Button>} />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total patterns" value={stats.total}  icon={LayersIcon} />
        <StatCard label="In use"         value={stats.inUse}  icon={LinkIcon} />
        <StatCard label="Unused"         value={stats.unused} icon={CircleDashedIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={LayersIcon}
          title="No patterns yet"
          description="Create one with theory + practical + internal split."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <Card key={p.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0a0a0a]">{p.name}</p>
                    <Badge variant="outline" className="mt-1 font-mono">{p.code}</Badge>
                  </div>
                  <PatternRowActions row={{
                    id: p.id, name: p.name, code: p.code, description: p.description,
                    theoryMarks: p.theoryMarks, practicalMarks: p.practicalMarks,
                    internalMarks: p.internalMarks, totalMarks: p.totalMarks, passMarks: p.passMarks,
                  }} />
                </div>
                {p.description ? <p className="line-clamp-2 text-xs text-[#6e655c]">{p.description}</p> : null}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-black/[.04] p-2">
                    <p className="text-[10px] uppercase text-[#6e655c]">Theory</p>
                    <p className="font-display text-lg font-semibold">{p.theoryMarks}</p>
                  </div>
                  <div className="rounded-lg bg-black/[.04] p-2">
                    <p className="text-[10px] uppercase text-[#6e655c]">Practical</p>
                    <p className="font-display text-lg font-semibold">{p.practicalMarks}</p>
                  </div>
                  <div className="rounded-lg bg-black/[.04] p-2">
                    <p className="text-[10px] uppercase text-[#6e655c]">Internal</p>
                    <p className="font-display text-lg font-semibold">{p.internalMarks}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6e655c]">Total / Pass</span>
                  <span className="font-mono font-semibold">{p.totalMarks} / {p.passMarks}</span>
                </div>
                <div className="text-[11px] text-[#6e655c]">{p._count.activities} activit{p._count.activities === 1 ? "y" : "ies"} using this</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
