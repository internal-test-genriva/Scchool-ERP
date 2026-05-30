import { ZapIcon, BanknoteIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listDirectPayments, directPaymentStats } from "@/server/direct-payment/service";
import { listAllStaffWithSalary } from "@/server/salary-detail/service";
import { formatINR, formatDate, initials } from "@/lib/format";
import { DirectPaymentForm } from "./direct-form";

export const dynamic = "force-dynamic";

const METHOD_COLOR: Record<string, "default" | "secondary" | "outline"> = {
  CASH: "secondary",
  CHEQUE: "outline",
  ONLINE: "default",
  BANK_TRANSFER: "default",
  UPI: "default",
};

export default async function DirectSalaryPayPage() {
  const [rows, stats, staff] = await Promise.all([
    listDirectPayments(),
    directPaymentStats(),
    listAllStaffWithSalary(),
  ]);

  return (
    <>
      <PageHeader
        title="Direct salary pay"
        description="Off-cycle disbursements: advances, bonuses, reimbursements, arrears. Recorded separately from monthly payroll."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Direct salary pay" },
        ]}
        actions={<DirectPaymentForm staff={staff.map((s) => ({ id: s.id, firstName: s.firstName, lastName: s.lastName, employeeNo: s.employeeNo }))} />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="This month total" value={formatINR(stats.totalPaise)} icon={BanknoteIcon} />
        <StatCard label="Transactions" value={stats.count} icon={ZapIcon} />
        <StatCard
          label="Top reason"
          value={Object.entries(stats.byReason).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"}
          hint={Object.entries(stats.byReason).length > 0 ? formatINR(Object.entries(stats.byReason).sort((a, b) => b[1] - a[1])[0]?.[1] ?? 0) : ""}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ZapIcon} title="No direct payments yet" description="Use New direct payment to record an off-cycle disbursement." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Amount</TableHead>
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
                          {p.staff.photoUrl ? <AvatarImage src={p.staff.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.staff.employeeNo} · {p.staff.designation}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="secondary" className="text-[10px]">{p.reason}</Badge></TableCell>
                    <TableCell><Badge variant={METHOD_COLOR[p.method]} className="text-[10px]">{p.method}</Badge></TableCell>
                    <TableCell className="text-sm tabular-nums">{formatDate(p.paidAt)}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.reference ?? "—"}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatINR(p.amountPaise)}</TableCell>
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
