import Link from "next/link";
import {
  WalletIcon, CheckCircleIcon, ClockIcon, BanknoteIcon, UsersIcon, FileStackIcon, ZapIcon, ListIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { payrollMonthSummary, listPayrolls } from "@/server/payroll/service";
import { directPaymentStats } from "@/server/direct-payment/service";
import { db } from "@/lib/db";
import { formatINR, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function monthLabel(y: number, m: number) {
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export default async function PayrollDashboardPage() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;

  const [summary, directStats, recentRuns, headcount, componentCount, templateCount] = await Promise.all([
    payrollMonthSummary(year, month),
    directPaymentStats(),
    listPayrolls({ year, month }),
    db.staff.count({ where: { deletedAt: null, status: { not: "INACTIVE" } } }),
    db.salaryComponent.count({ where: { active: true } }),
    db.salaryTemplate.count({ where: { active: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Payroll dashboard"
        description={`Overview for ${monthLabel(year, month)}. Current month payroll, components, and quick actions.`}
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Payroll" }]}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Headcount"
          value={headcount}
          icon={UsersIcon}
          hint="Active + on-leave staff"
        />
        <StatCard
          label="This month — total"
          value={formatINR(summary.totalPaise)}
          icon={BanknoteIcon}
          hint={`${summary.count} payslip${summary.count === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Paid"
          value={formatINR(summary.paidPaise)}
          icon={CheckCircleIcon}
          hint={`${summary.paidCount} paid · ${summary.approvedCount} approved`}
        />
        <StatCard
          label="Direct payments (mo)"
          value={formatINR(directStats.totalPaise)}
          icon={ZapIcon}
          hint={`${directStats.count} txn${directStats.count === 1 ? "" : "s"}`}
        />
      </div>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Drafts
              </p>
              <ClockIcon className="size-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-semibold">{summary.draftCount}</p>
            <p className="text-xs text-muted-foreground">Editable until lock day</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Components
              </p>
              <ListIcon className="size-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-semibold">{componentCount}</p>
            <p className="text-xs text-muted-foreground">Active salary components</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Templates
              </p>
              <FileStackIcon className="size-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-semibold">{templateCount}</p>
            <p className="text-xs text-muted-foreground">Reusable salary templates</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Period
              </p>
              <WalletIcon className="size-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-semibold">{monthLabel(year, month)}</p>
            <p className="text-xs text-muted-foreground">Currently active period</p>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Quick actions</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          <QuickAction href="/admin/payroll/pay" label="Run payroll" icon={WalletIcon} />
          <QuickAction href="/admin/payroll/direct" label="Direct payment" icon={ZapIcon} />
          <QuickAction href="/admin/payroll/components" label="Components" icon={ListIcon} />
          <QuickAction href="/admin/payroll/templates" label="Templates" icon={FileStackIcon} />
          <QuickAction href="/admin/payroll/reports" label="Reports" icon={BanknoteIcon} />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent payslips ({monthLabel(year, month)})</h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/payroll/pay">View all</Link>
          </Button>
        </div>
        {recentRuns.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              No payroll generated for {monthLabel(year, month)} yet.
              <div className="mt-3">
                <Button asChild size="sm">
                  <Link href="/admin/payroll/pay">Generate now →</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">Employee</th>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Net</th>
                  <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentRuns.slice(0, 10).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2">
                      <p className="font-medium">{p.staff.firstName} {p.staff.lastName}</p>
                      <p className="text-xs text-muted-foreground">{p.staff.employeeNo}</p>
                    </td>
                    <td className="px-4 py-2">
                      {p.status === "PAID" ? <Badge>Paid</Badge>
                        : p.status === "APPROVED" ? <Badge variant="outline">Approved</Badge>
                        : p.status === "DRAFT" ? <Badge variant="secondary">Draft</Badge>
                        : <Badge variant="destructive">Cancelled</Badge>}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatINR(p.netPaise)}</td>
                    <td className="px-4 py-2 text-right text-xs text-muted-foreground tabular-nums">
                      {p.paidAt ? formatDate(p.paidAt) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function QuickAction({
  href, label, icon: Icon,
}: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Link href={href}>
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="flex flex-col items-center gap-2 p-4 text-center">
          <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
            <Icon className="size-4" />
          </div>
          <p className="text-xs font-medium">{label}</p>
        </CardContent>
      </Card>
    </Link>
  );
}
