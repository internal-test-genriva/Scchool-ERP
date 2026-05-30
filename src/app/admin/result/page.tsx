import Link from "next/link";
import {
  BarChart3Icon, LayersIcon, ActivityIcon, HashIcon, SquareCheckIcon,
  FileUpIcon, SlidersHorizontalIcon, UserCheckIcon, PieChartIcon, ArrowRightIcon, TrendingUpIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/charts/progress-ring";
import { examActivityStats } from "@/server/exam-activity/service";
import { typeOfExamStats } from "@/server/type-of-exam/service";
import { examPatternStats } from "@/server/exam-pattern/service";
import { resultAnalysis } from "@/server/result-view/service";

export const dynamic = "force-dynamic";

const quickLinks = [
  { href: "/admin/result/exam-pattern",   label: "Exam Pattern",         icon: LayersIcon,             desc: "Mark distribution templates" },
  { href: "/admin/result/type-of-exam",   label: "Type Of Exam",         icon: ActivityIcon,           desc: "Term, Unit Test, Final…" },
  { href: "/admin/result/exam-activity",  label: "Exam Activity",        icon: BarChart3Icon,          desc: "Schedule actual papers" },
  { href: "/admin/result/mark-entry",     label: "Mark Entry",           icon: HashIcon,               desc: "Per-student marks" },
  { href: "/admin/result/result-view",    label: "Result View",          icon: SquareCheckIcon,        desc: "View by activity / class" },
  { href: "/admin/result/result-upload",  label: "Result Upload",        icon: FileUpIcon,             desc: "Bulk import marks (CSV)" },
  { href: "/admin/result/configuration",  label: "Configuration",        icon: SlidersHorizontalIcon,  desc: "Grade schemes per class" },
  { href: "/admin/result/student-result", label: "Student Result",       icon: UserCheckIcon,          desc: "Per-student report card" },
  { href: "/admin/result/analysis",       label: "Result Analysis",      icon: PieChartIcon,           desc: "Pass %, grade chart, toppers" },
];

export default async function ResultDashboardPage() {
  const [act, typ, pat, ana] = await Promise.all([
    examActivityStats(),
    typeOfExamStats(),
    examPatternStats(),
    resultAnalysis(),
  ]);

  return (
    <>
      <PageHeader
        title="Result Dashboard"
        description="Pattern → Type → Activity → Marks → Results."
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Result" }]}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
        <StatCard label="Exam types"        value={typ.total}         hint={`${typ.active} active`}     icon={ActivityIcon} />
        <StatCard label="Patterns"          value={pat.total}         hint={`${pat.inUse} in use`}      icon={LayersIcon} />
        <StatCard label="Activities"        value={act.total}         hint={`${act.scheduled} scheduled`} icon={BarChart3Icon} />
        <StatCard label="Completed"         value={act.completed}     hint={`${act.published} published`} icon={SquareCheckIcon} />
        <StatCard label="Upcoming (7d)"     value={act.upcoming}                                          icon={TrendingUpIcon} />
        <StatCard label="Mark entries"      value={ana.total}         hint={`${ana.absent} absent`}     icon={HashIcon} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Pass rate</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center gap-6 p-6">
            <ProgressRing value={Math.round(ana.passPct)} max={100} size={120} thickness={10} color="#10b981" label="passed" />
            <div className="space-y-1.5 text-sm">
              <div className="text-[#6e655c]">Avg score</div>
              <div className="font-display text-3xl font-semibold">{Math.round(ana.avgPct)}%</div>
              <div className="text-xs text-[#6e655c]">{ana.passed} pass / {ana.present - ana.passed} fail / {ana.absent} absent</div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm">Grade distribution</CardTitle>
            <Badge variant="outline">overall</Badge>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              {Object.entries(ana.gradeDistribution).map(([g, n]) => {
                const max = Math.max(1, ...Object.values(ana.gradeDistribution));
                const w = (n / max) * 100;
                return (
                  <div key={g} className="flex items-center gap-3 text-sm">
                    <span className="w-10 font-mono font-semibold">{g}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/[.06]">
                      <div className="h-full rounded-full bg-[var(--brand-9,#E85002)]" style={{ width: `${w}%` }} />
                    </div>
                    <span className="w-12 text-right tabular-nums text-[#6e655c]">{n}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#6e655c]">Quick links</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((q) => {
            const Icon = q.icon;
            return (
              <Link key={q.href} href={q.href}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="grid size-10 place-items-center rounded-xl bg-[var(--brand-3,#fff1e6)] text-[var(--brand-11,#a83a02)]">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#0a0a0a]">{q.label}</p>
                      <p className="text-xs text-[#6e655c]">{q.desc}</p>
                    </div>
                    <ArrowRightIcon className="size-4 text-[#6e655c]" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
