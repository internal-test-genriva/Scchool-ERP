import {
  InboxIcon,
  CheckIcon,
  XIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { Pagination } from "@/components/pagination";
import { StatCard } from "@/components/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  listApplications,
  leaveStatusOptions,
} from "@/server/leave-application/service";
import { listLeaveTypes } from "@/server/leave-type/service";
import { db } from "@/lib/db";
import type { LeaveStatus } from "@prisma/client";
import { formatDate, initials } from "@/lib/format";
import { ReviewDialog } from "./review-dialog";

export const dynamic = "force-dynamic";

type Search = {
  page?: string;
  q?: string;
  status?: string;
  leaveTypeId?: string;
};

const STATUS_VARIANT: Record<
  LeaveStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  PENDING: "secondary",
  APPROVED: "default",
  REJECTED: "destructive",
  CANCELLED: "outline",
};

async function pendingCount() {
  return db.leaveApplication.count({ where: { status: "PENDING" } });
}
async function approvedThisMonth() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return db.leaveApplication.count({
    where: { status: "APPROVED", actedAt: { gte: start } },
  });
}
async function rejectedThisMonth() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return db.leaveApplication.count({
    where: { status: "REJECTED", actedAt: { gte: start } },
  });
}

export default async function LeaveApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const page = Number(sp.page) || 1;

  const validStatus = (leaveStatusOptions as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as LeaveStatus)
    : undefined;

  const [{ rows, total, pageCount }, types, pending, approvedM, rejectedM] =
    await Promise.all([
      listApplications({
        page,
        q: sp.q,
        status: validStatus,
        leaveTypeId: sp.leaveTypeId,
      }),
      listLeaveTypes(),
      pendingCount(),
      approvedThisMonth(),
      rejectedThisMonth(),
    ]);

  return (
    <>
      <PageHeader
        title="Leave applications"
        description="Review pending requests, see history, take action."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Leave" },
        ]}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Pending" value={pending} icon={InboxIcon} hint="Awaiting action" />
        <StatCard label="Approved this month" value={approvedM} icon={CheckIcon} />
        <StatCard label="Rejected this month" value={rejectedM} icon={XIcon} />
        <StatCard label="Total applications" value={total} hint="Matching filters" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput placeholder="Search by staff name, employee no, or reason" />
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            param="leaveTypeId"
            placeholder="All types"
            options={types.map((t) => ({ value: t.id, label: t.name }))}
          />
          <FilterSelect
            param="status"
            placeholder="All statuses"
            options={leaveStatusOptions.map((s) => ({ value: s, label: s }))}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title="No applications match your filters"
          description="Once staff start applying for leave, requests will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-right">Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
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
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">
                            {r.staff.employeeNo}
                            {r.staff.department?.name ? ` · ${r.staff.department.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{r.leaveType.code}</Badge>
                      {!r.leaveType.isPaid ? (
                        <Badge variant="outline" className="ml-1 text-[10px]">unpaid</Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(r.fromDate)}
                      {r.fromDate.getTime() !== r.toDate.getTime() ? (
                        <> → {formatDate(r.toDate)}</>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium">
                      {r.daysCount}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground" title={r.reason}>
                      {r.reason}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {r.status === "PENDING" ? (
                        <div className="flex justify-end gap-1">
                          <ReviewDialog
                            mode="approve"
                            applicationId={r.id}
                            staffName={name}
                            leaveTypeName={r.leaveType.name}
                            daysCount={r.daysCount}
                            trigger={
                              <Button size="sm" variant="outline">
                                <CheckIcon className="size-3.5" />
                                Approve
                              </Button>
                            }
                          />
                          <ReviewDialog
                            mode="reject"
                            applicationId={r.id}
                            staffName={name}
                            leaveTypeName={r.leaveType.name}
                            daysCount={r.daysCount}
                            trigger={
                              <Button size="sm" variant="ghost">
                                <XIcon className="size-3.5" />
                                Reject
                              </Button>
                            }
                          />
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {r.actedAt ? formatDate(r.actedAt) : "—"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Pagination page={page} pageCount={pageCount} total={total} />
    </>
  );
}
