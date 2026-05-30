import { WalletIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listPayrolls, payrollMonthSummary } from "@/server/payroll/service";
import { formatINR, initials } from "@/lib/format";
import { GeneratePayrollForm } from "@/app/admin/staff/payroll/generate-form";
import { PeriodPicker } from "@/app/admin/staff/payroll/period-picker";
import { PayrollStatusActions } from "@/app/admin/staff/payroll/status-actions";

export const dynamic = "force-dynamic";

type Search = { year?: string; month?: string };

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const STATUS_VARIANT: Record<
  "DRAFT" | "APPROVED" | "PAID" | "CANCELLED",
  "default" | "secondary" | "outline" | "destructive"
> = {
  DRAFT: "secondary",
  APPROVED: "default",
  PAID: "outline",
  CANCELLED: "destructive",
};

export default async function SalaryPayPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const now = new Date();
  const year = Number(sp.year) || now.getFullYear();
  const month = Number(sp.month) || now.getMonth() + 1;

  const [rows, summary] = await Promise.all([
    listPayrolls({ year, month }),
    payrollMonthSummary(year, month),
  ]);

  return (
    <>
      <PageHeader
        title="Salary pay"
        description={`Run and approve monthly payroll for ${MONTH_NAMES[month - 1]} ${year}`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Salary pay" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <PeriodPicker year={year} month={month} />
            <GeneratePayrollForm defaultYear={year} defaultMonth={month} />
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total payroll"
          value={formatINR(summary.totalPaise)}
          hint={`${summary.count} payslip${summary.count === 1 ? "" : "s"}`}
        />
        <StatCard label="Draft" value={summary.draftCount} hint="Editable" />
        <StatCard label="Approved" value={summary.approvedCount} hint="Ready to pay" />
        <StatCard
          label="Paid"
          value={formatINR(summary.paidPaise)}
          hint={`${summary.paidCount} processed`}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={WalletIcon}
          title="No payroll for this month"
          description={`Click "Generate payroll" to create draft rows for ${MONTH_NAMES[month - 1]} ${year}.`}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Basic</TableHead>
                <TableHead className="text-right">HRA</TableHead>
                <TableHead className="text-right">Allowances</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="text-right">Days</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => {
                const name = `${p.staff.firstName} ${p.staff.lastName}`;
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {p.staff.photoUrl ? (
                            <AvatarImage src={p.staff.photoUrl} alt={name} />
                          ) : null}
                          <AvatarFallback className="text-[10px]">
                            {initials(name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{p.staff.employeeNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.staff.department?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(p.basicPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(p.hraPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(p.allowancesPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums text-rose-600">
                      {p.deductionsPaise > 0 ? `-${formatINR(p.deductionsPaise)}` : "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatINR(p.netPaise)}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                      {p.presentDays}/{p.workingDays}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[p.status]}>{p.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <PayrollStatusActions id={p.id} status={p.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
