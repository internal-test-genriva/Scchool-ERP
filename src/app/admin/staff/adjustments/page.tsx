import { PlusIcon, SlidersHorizontalIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import type { AdjustmentKind, AdjustmentStatus } from "@prisma/client";
import {
  listAdjustments,
  adjustmentKinds,
  adjustmentStatuses,
} from "@/server/payroll-adjustment/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { formatINR, initials } from "@/lib/format";
import { AdjustmentForm } from "./adjustment-form";
import { AdjustmentRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { status?: string; kind?: string; q?: string };

const KIND_VARIANT: Record<AdjustmentKind, "default" | "secondary" | "destructive"> = {
  BONUS: "default",
  REIMBURSEMENT: "default",
  DEDUCTION: "destructive",
};
const STATUS_VARIANT: Record<AdjustmentStatus, "default" | "secondary" | "outline" | "destructive"> = {
  PENDING: "secondary",
  APPLIED: "outline",
  CANCELLED: "destructive",
};
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default async function AdjustmentsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const validStatus = (adjustmentStatuses as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as AdjustmentStatus)
    : undefined;
  const validKind = (adjustmentKinds as readonly string[]).includes(sp.kind ?? "")
    ? (sp.kind as AdjustmentKind)
    : undefined;

  const now = new Date();
  const [rows, staff] = await Promise.all([
    listAdjustments({ status: validStatus, kind: validKind, q: sp.q }),
    listAllStaffBrief(),
  ]);

  const stats = {
    pending: rows.filter((r) => r.status === "PENDING").length,
    bonus: rows.filter((r) => r.kind === "BONUS" && r.status !== "CANCELLED")
      .reduce((s, r) => s + r.amountPaise, 0),
    reimb: rows.filter((r) => r.kind === "REIMBURSEMENT" && r.status !== "CANCELLED")
      .reduce((s, r) => s + r.amountPaise, 0),
    ded: rows.filter((r) => r.kind === "DEDUCTION" && r.status !== "CANCELLED")
      .reduce((s, r) => s + r.amountPaise, 0),
  };

  return (
    <>
      <PageHeader
        title="Payroll adjustments"
        description="Bonus, reimbursement, or one-off deduction. Folded into payroll when you generate that month."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Adjustments" },
        ]}
        actions={
          <AdjustmentForm
            staff={staff}
            defaultYear={now.getFullYear()}
            defaultMonth={now.getMonth() + 1}
            trigger={<Button><PlusIcon className="size-4" />New adjustment</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Pending" value={stats.pending} hint="Will apply on next payroll gen" />
        <StatCard label="Bonuses (active)" value={formatINR(stats.bonus)} hint="Across all months" />
        <StatCard label="Reimbursements" value={formatINR(stats.reimb)} hint="Across all months" />
        <StatCard label="Deductions" value={formatINR(stats.ded)} hint="One-off deductions" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput placeholder="Search by staff name, employee no, or reason" />
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            param="kind"
            placeholder="All kinds"
            options={adjustmentKinds.map((k) => ({ value: k, label: k }))}
          />
          <FilterSelect
            param="status"
            placeholder="All statuses"
            options={adjustmentStatuses.map((s) => ({ value: s, label: s }))}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontalIcon}
          title="No adjustments match your filters"
          description="Use New adjustment to add a bonus, reimbursement, or one-off deduction tied to a specific month."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>For</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const name = `${r.staff.firstName} ${r.staff.lastName}`;
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {r.staff.photoUrl ? <AvatarImage src={r.staff.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{r.staff.employeeNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={KIND_VARIANT[r.kind]}>{r.kind}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium">
                      {r.kind === "DEDUCTION" ? "-" : "+"}{formatINR(r.amountPaise)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {MONTH_NAMES[r.month - 1]} {r.year}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground" title={r.reason}>
                      {r.reason}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <AdjustmentRowActions id={r.id} status={r.status} />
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
