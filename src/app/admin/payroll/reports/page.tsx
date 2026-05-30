import Link from "next/link";
import { FileTextIcon, DownloadIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/filter-select";
import { EmptyState } from "@/components/empty-state";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listPayrolls, payrollMonthSummary } from "@/server/payroll/service";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

const MONTH_NAMES = [
  "January","February","March","April","May","June","July","August","September","October","November","December",
];

type Search = { year?: string; month?: string; departmentId?: string; status?: string };

export default async function PayrollReportsPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const now = new Date();
  const year = Number(sp.year) || now.getFullYear();
  const month = Number(sp.month) || now.getMonth() + 1;

  // Department filter is now pushed down to listPayrolls — name-based JS
  // post-filtering was fragile (two departments named "Admin" across years
  // would collide, and dropping a department mid-filter silently failed).
  const [rows, summary, departments] = await Promise.all([
    listPayrolls({
      year,
      month,
      departmentId: sp.departmentId || undefined,
      status: (["DRAFT", "APPROVED", "PAID", "CANCELLED"] as const).includes(
        sp.status as never,
      )
        ? (sp.status as "DRAFT" | "APPROVED" | "PAID" | "CANCELLED")
        : undefined,
    }),
    payrollMonthSummary(year, month),
    db.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  const filtered = rows;

  // Department breakdown keyed by departmentId — same architectural fix:
  // two departments sharing a name will no longer merge.
  const byDept = new Map<string, { id: string; name: string; total: number; count: number }>();
  for (const r of rows) {
    const id = r.staff.departmentId ?? "__unassigned__";
    const name = r.staff.department?.name ?? "Unassigned";
    const cur = byDept.get(id) ?? { id, name, total: 0, count: 0 };
    cur.total += r.netPaise;
    cur.count++;
    byDept.set(id, cur);
  }
  const deptRows = [...byDept.values()].sort((a, b) => b.total - a.total);

  const yearOptions = Array.from({ length: 5 }, (_, i) => year - 2 + i).map((y) => ({
    value: String(y),
    label: String(y),
  }));
  const monthOptions = MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m }));

  const csvHref = `/api/payroll/reports/csv?year=${year}&month=${month}`;

  return (
    <>
      <PageHeader
        title="Payroll reports"
        description={`Salary register, statutory summary, department breakdown for ${MONTH_NAMES[month - 1]} ${year}`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Reports" },
        ]}
        actions={
          <Button asChild>
            <Link href={csvHref} target="_blank">
              <DownloadIcon className="size-4" /> Export CSV
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect param="year" placeholder={String(year)} options={yearOptions} />
        <FilterSelect param="month" placeholder={MONTH_NAMES[month - 1]} options={monthOptions} />
        <FilterSelect
          param="departmentId"
          placeholder="All departments"
          options={departments.map((d) => ({ value: d.id, label: d.name }))}
        />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={[
            { value: "DRAFT", label: "Draft" },
            { value: "APPROVED", label: "Approved" },
            { value: "PAID", label: "Paid" },
            { value: "CANCELLED", label: "Cancelled" },
          ]}
        />
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <SummaryCard label="Total payroll" value={formatINR(summary.totalPaise)} subtitle={`${summary.count} records`} />
        <SummaryCard label="Paid" value={formatINR(summary.paidPaise)} subtitle={`${summary.paidCount} paid`} />
        <SummaryCard label="Approved" value={summary.approvedCount} subtitle="Ready to pay" />
        <SummaryCard label="Draft" value={summary.draftCount} subtitle="Editable" />
      </div>

      {/* Department breakdown */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Department breakdown</h2>
        {deptRows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payroll for selected period.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Headcount</TableHead>
                  <TableHead className="text-right">Net payroll</TableHead>
                  <TableHead className="text-right">Avg per head</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deptRows.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{d.count}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(d.total)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {formatINR(Math.round(d.total / Math.max(1, d.count)))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Salary register */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Salary register</h2>
        {filtered.length === 0 ? (
          <EmptyState icon={FileTextIcon} title="No records" description="Try a different period or remove filters." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Employee</TableHead>
                  <TableHead>Dept</TableHead>
                  <TableHead className="text-right">Basic</TableHead>
                  <TableHead className="text-right">HRA</TableHead>
                  <TableHead className="text-right">Allow.</TableHead>
                  <TableHead className="text-right">Deduct.</TableHead>
                  <TableHead className="text-right">Net</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <p className="text-sm font-medium">{p.staff.firstName} {p.staff.lastName}</p>
                      <p className="text-xs text-muted-foreground">{p.staff.employeeNo}</p>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.staff.department?.name ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(p.basicPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(p.hraPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(p.allowancesPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums text-rose-600">
                      {p.deductionsPaise > 0 ? `-${formatINR(p.deductionsPaise)}` : "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatINR(p.netPaise)}</TableCell>
                    <TableCell><Badge variant="secondary" className="text-[10px]">{p.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}

function SummaryCard({ label, value, subtitle }: { label: string; value: string | number; subtitle?: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold tabular-nums">{value}</p>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </CardContent>
    </Card>
  );
}
