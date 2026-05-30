import Link from "next/link";
import {
  SquareCheckIcon, TrendingUpIcon, AwardIcon, UsersIcon,
  AlertTriangleIcon, XCircleIcon, ArrowRightIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ProgressRing } from "@/components/charts/progress-ring";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listExamActivities } from "@/server/exam-activity/service";
import { getResultsForActivity } from "@/server/result-view/service";
import { ActivityPicker } from "../mark-entry/activity-picker";

export const dynamic = "force-dynamic";

export default async function ResultViewPage({
  searchParams,
}: {
  searchParams: Promise<{ activityId?: string }>;
}) {
  const sp = await searchParams;
  const activityId = sp.activityId;
  const activities = await listExamActivities();
  const data = activityId ? await getResultsForActivity(activityId) : null;

  return (
    <>
      <PageHeader
        title="Result View"
        description="Per-activity result with rank, pass %, top scorer."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Result View" }]}
      />

      <ActivityPicker
        value={activityId}
        activities={activities.map((a) => ({ id: a.id, name: a.name, date: a.examDate.toISOString().slice(0, 10) }))}
      />

      {!data || !data.activity ? (
        <EmptyState
          icon={SquareCheckIcon}
          title="Pick an activity above"
          description="Choose an exam activity to view its results."
        />
      ) : data.rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <SquareCheckIcon className="size-10 text-[#6e655c]" />
            <p className="font-semibold">No marks entered yet</p>
            <p className="text-sm text-[#6e655c]">Enter marks for this activity first.</p>
            <Link href={`/admin/result/mark-entry?activityId=${data.activity.id}`}>
              <Button>Go to Mark Entry<ArrowRightIcon className="size-4" /></Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-black/5 bg-white p-3 text-sm">
            <span className="font-semibold">{data.activity.name}</span>
            <Badge variant="outline">{data.activity.status}</Badge>
            <Badge variant="outline" className="font-mono">
              {data.activity.totalMarks} marks · pass {data.activity.passMarks}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <StatCard label="Total"    value={data.stats.totalCount}   icon={UsersIcon} />
            <StatCard label="Present"  value={data.stats.presentCount} icon={SquareCheckIcon} />
            <StatCard label="Passed"   value={data.stats.passedCount}  icon={AwardIcon} />
            <StatCard label="Failed"   value={data.stats.failedCount}  icon={AlertTriangleIcon} />
            <StatCard label="Absent"   value={data.stats.absentCount}  icon={XCircleIcon} />
            <StatCard label="Top mark" value={data.stats.topMarks ?? 0} hint={`avg ${data.stats.avg.toFixed(1)}`} icon={TrendingUpIcon} />
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Card>
              <CardContent className="flex items-center justify-center gap-6 p-6">
                <ProgressRing value={Math.round(data.stats.passPct)} max={100} size={120} thickness={10} color="#10b981" label="pass" />
                <div className="text-sm">
                  <div className="text-[#6e655c]">Class average</div>
                  <div className="font-display text-2xl font-semibold">{data.stats.avg.toFixed(1)}</div>
                  <div className="text-xs text-[#6e655c]">out of {data.activity.totalMarks}</div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardContent className="space-y-2 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6e655c]">Top 5</p>
                <ol className="space-y-1.5">
                  {data.rows.slice(0, 5).map((r, i) => (
                    <li key={r.id} className="flex items-center gap-3 text-sm">
                      <span className="grid size-7 place-items-center rounded-full bg-[var(--brand-3,#fff1e6)] text-xs font-bold text-[var(--brand-11,#a83a02)]">{i + 1}</span>
                      <span className="flex-1 font-medium">{r.name}</span>
                      <span className="font-mono tabular-nums">{r.marks ?? "—"}</span>
                      <span className="w-12 text-right text-xs text-[#6e655c]">{r.percent?.toFixed(1) ?? "—"}%</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>

          <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Rank</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead className="w-24">Roll</TableHead>
                  <TableHead className="w-24">Adm No</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Marks</TableHead>
                  <TableHead className="text-right">%</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Remark</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      {r.rank != null
                        ? <Badge variant="outline" className="font-mono">#{r.rank}</Badge>
                        : <span className="text-xs text-[#6e655c]">—</span>}
                    </TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell className="font-mono text-xs">{r.rollNo}</TableCell>
                    <TableCell className="font-mono text-xs">{r.admissionNo}</TableCell>
                    <TableCell>
                      {r.status === "ABSENT"
                        ? <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">Absent</Badge>
                        : r.status === "EXEMPTED"
                        ? <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600">Exempt</Badge>
                        : <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Present</Badge>}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{r.marks ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.percent?.toFixed(1) ?? "—"}</TableCell>
                    <TableCell>
                      {r.status !== "PRESENT" || r.marks == null
                        ? <span className="text-xs text-[#6e655c]">—</span>
                        : r.passed
                        ? <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Pass</Badge>
                        : <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">Fail</Badge>}
                    </TableCell>
                    <TableCell className="text-xs text-[#6e655c]">{r.remark ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </>
  );
}
