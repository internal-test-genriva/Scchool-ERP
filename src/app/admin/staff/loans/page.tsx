import { PlusIcon, LandmarkIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { StatCard } from "@/components/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LoanStatus } from "@prisma/client";
import {
  listLoans,
  loanStatusOptions,
  loanSummary,
} from "@/server/loan/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { formatINR, initials } from "@/lib/format";
import { LoanForm } from "./loan-form";
import { LoanRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { status?: string; q?: string };

const STATUS_VARIANT: Record<
  LoanStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  REQUESTED: "secondary",
  APPROVED: "default",
  DISBURSED: "outline",
  CLOSED: "outline",
  CANCELLED: "destructive",
};

export default async function LoansPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const validStatus = (loanStatusOptions as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as LoanStatus)
    : undefined;

  const [loans, staff] = await Promise.all([
    listLoans({ status: validStatus, q: sp.q }),
    listAllStaffBrief(),
  ]);

  const stats = {
    requested: loans.filter((l) => l.status === "REQUESTED").length,
    disbursed: loans.filter((l) => l.status === "DISBURSED").length,
    outstanding: loans
      .filter((l) => l.status === "DISBURSED")
      .reduce((s, l) => s + loanSummary(l).outstandingPaise, 0),
    closed: loans.filter((l) => l.status === "CLOSED").length,
  };

  return (
    <>
      <PageHeader
        title="Loans & advances"
        description="Salary advances and loans with auto-deducted EMIs in payroll."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Loans" },
        ]}
        actions={
          <LoanForm
            staff={staff}
            trigger={<Button><PlusIcon className="size-4" />New loan</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Requested" value={stats.requested} hint="Awaiting approval" />
        <StatCard label="Active (disbursed)" value={stats.disbursed} hint="EMI in progress" />
        <StatCard label="Outstanding" value={formatINR(stats.outstanding)} hint="Across active loans" />
        <StatCard label="Closed" value={stats.closed} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput placeholder="Search by staff name or employee no" />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={loanStatusOptions.map((s) => ({ value: s, label: s }))}
        />
      </div>

      {loans.length === 0 ? (
        <EmptyState
          icon={LandmarkIcon}
          title="No loans yet"
          description="Use New loan to create a request. Approve, then disburse, then EMIs start coming out of payroll automatically."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead className="text-right">Principal</TableHead>
                <TableHead className="text-right">EMI</TableHead>
                <TableHead className="text-right">Tenure</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loans.map((l) => {
                const name = `${l.staff.firstName} ${l.staff.lastName}`;
                const sum = loanSummary(l);
                return (
                  <TableRow key={l.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {l.staff.photoUrl ? <AvatarImage src={l.staff.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{l.staff.employeeNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(l.principalPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(l.emiPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.tenureMonths} mo</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <div className="h-full bg-emerald-500" style={{ width: `${sum.progress}%` }} />
                        </div>
                        <span className="text-xs tabular-nums text-muted-foreground">{sum.progress}%</span>
                      </div>
                      <p className="mt-1 text-[10px] text-muted-foreground tabular-nums">
                        {formatINR(sum.repaidPaise)} of {formatINR(l.principalPaise)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[l.status]}>{l.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <LoanRowActions id={l.id} status={l.status} />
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
