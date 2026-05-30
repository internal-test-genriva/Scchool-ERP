import { PieChartIcon, TrendingUpIcon, UsersIcon, AwardIcon, AlertTriangleIcon, XCircleIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/charts/progress-ring";
import { resultAnalysis } from "@/server/result-view/service";

export const dynamic = "force-dynamic";

export default async function AnalysisPage() {
  const a = await resultAnalysis();

  const maxDist = Math.max(1, ...Object.values(a.gradeDistribution));
  const topActivities = [...a.byActivity].sort((x, y) => y.passPct - x.passPct).slice(0, 6);
  const worstActivities = [...a.byActivity].sort((x, y) => x.passPct - y.passPct).slice(0, 6);

  return (
    <>
      <PageHeader
        title="Result Analysis"
        description="Pass %, grade distribution, top & weakest performing activities."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Analysis" }]}
        actions={<Badge>New</Badge>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Entries" value={a.total}                          icon={UsersIcon} />
        <StatCard label="Present" value={a.present}                        icon={TrendingUpIcon} />
        <StatCard label="Passed"  value={a.passed}                         icon={AwardIcon} />
        <StatCard label="Failed"  value={a.present - a.passed}             icon={AlertTriangleIcon} />
        <StatCard label="Absent"  value={a.absent}                         icon={XCircleIcon} />
        <StatCard label="Avg %"   value={`${a.avgPct.toFixed(1)}%`}        icon={PieChartIcon} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-sm">Overall pass rate</CardTitle></CardHeader>
          <CardContent className="flex items-center justify-center gap-6 p-6">
            <ProgressRing value={Math.round(a.passPct)} max={100} size={140} thickness={12} color="#10b981" label="passed" />
            <div className="text-sm">
              <p className="text-[#6e655c]">Pass %</p>
              <p className="font-display text-4xl font-semibold">{a.passPct.toFixed(1)}%</p>
              <p className="mt-1 text-xs text-[#6e655c]">
                {a.passed} pass / {a.present - a.passed} fail / {a.absent} absent
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Grade distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4">
            {Object.entries(a.gradeDistribution).map(([g, n]) => {
              const w = (n / maxDist) * 100;
              return (
                <div key={g} className="flex items-center gap-3 text-sm">
                  <span className="w-10 font-mono font-semibold">{g}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/[.06]">
                    <div className="h-full rounded-full bg-[var(--brand-9,#E85002)]" style={{ width: `${w}%` }} />
                  </div>
                  <span className="w-12 text-right tabular-nums text-[#6e655c]">{n}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Top performing activities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4">
            {topActivities.length === 0 ? (
              <p className="p-2 text-sm text-[#6e655c]">No data yet.</p>
            ) : topActivities.map((act) => (
              <div key={act.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{act.name}</p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[.06]">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, act.passPct)}%` }} />
                  </div>
                </div>
                <span className="w-14 text-right text-xs tabular-nums text-[#6e655c]">{act.passPct.toFixed(1)}%</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Weakest performing activities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4">
            {worstActivities.length === 0 ? (
              <p className="p-2 text-sm text-[#6e655c]">No data yet.</p>
            ) : worstActivities.map((act) => (
              <div key={act.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{act.name}</p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[.06]">
                    <div className="h-full rounded-full bg-rose-500" style={{ width: `${Math.min(100, 100 - act.passPct)}%` }} />
                  </div>
                </div>
                <span className="w-14 text-right text-xs tabular-nums text-[#6e655c]">{act.passPct.toFixed(1)}%</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
