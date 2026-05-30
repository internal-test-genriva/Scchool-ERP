import { PalmtreeIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { LeaveStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import { getStaffByUserId } from "@/server/staff/service";
import { getStaffBalances } from "@/server/leave-balance/service";
import { listApplications } from "@/server/leave-application/service";
import { listLeaveTypes } from "@/server/leave-type/service";
import { formatDate } from "@/lib/format";
import { ApplyForLeaveForm } from "./apply-form";
import { CancelOwnLeaveButton } from "./cancel-button";

export const dynamic = "force-dynamic";

const COLOR_TEXT: Record<string, string> = {
  blue:    "text-blue-700 dark:text-blue-300",
  emerald: "text-emerald-700 dark:text-emerald-300",
  amber:   "text-amber-700 dark:text-amber-300",
  rose:    "text-rose-700 dark:text-rose-300",
  violet:  "text-violet-700 dark:text-violet-300",
  cyan:    "text-cyan-700 dark:text-cyan-300",
  pink:    "text-pink-700 dark:text-pink-300",
};
const COLOR_BG: Record<string, string> = {
  blue:    "bg-blue-500/15",
  emerald: "bg-emerald-500/15",
  amber:   "bg-amber-500/15",
  rose:    "bg-rose-500/15",
  violet:  "bg-violet-500/15",
  cyan:    "bg-cyan-500/15",
  pink:    "bg-pink-500/15",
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

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export default async function TeacherLeavePage() {
  const session = await requireRole(["TEACHER"]);
  const staff = await getStaffByUserId(session.user.id);

  if (!staff) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My leave"
          crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Leave" }]}
        />
        <EmptyState
          icon={PalmtreeIcon}
          title="No staff profile linked"
          description="Your user account isn't linked to a staff record. Ask admin to set this up."
        />
      </div>
    );
  }

  const year = new Date().getFullYear();
  const [balances, types, apps] = await Promise.all([
    getStaffBalances(staff.id, year),
    listLeaveTypes({ activeOnly: true }),
    listApplications({ staffId: staff.id, pageSize: 50 }),
  ]);

  const applicableTypes = types.map((t) => ({
    id: t.id,
    name: t.name,
    code: t.code,
    isPaid: t.isPaid,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My leave"
        description={`Balances for ${year}, plus your application history.`}
        crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Leave" }]}
        actions={
          <ApplyForLeaveForm
            leaveTypes={applicableTypes}
            defaultDate={todayISO()}
            trigger={
              <Button>
                <PlusIcon className="size-4" />
                Apply for leave
              </Button>
            }
          />
        }
      />

      {balances.length === 0 ? (
        <EmptyState
          icon={PalmtreeIcon}
          title="No leave quotas assigned yet"
          description="Once admin assigns you leave, balances will appear here."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {balances.map((b) => {
            const isNeg = b.available < 0;
            const isLow = !isNeg && b.available < 1;
            return (
              <Card key={b.leaveTypeId} className={cn("border", COLOR_BG[b.leaveTypeColor] ?? "")}>
                <CardContent className="p-4">
                  <p className={cn("text-[10px] uppercase tracking-wider font-medium", COLOR_TEXT[b.leaveTypeColor] ?? "text-muted-foreground")}>
                    {b.leaveTypeCode}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{b.leaveTypeName}</p>
                  <p className={cn(
                    "mt-2 text-2xl font-semibold tabular-nums",
                    isNeg ? "text-rose-600" : isLow ? "text-amber-600" : "",
                  )}>
                    {b.available}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
                    {b.allocated + b.carriedForward} alloc · {b.taken} used
                    {b.pending > 0 ? ` · ${b.pending} pending` : ""}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold">Application history</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Pending requests can be cancelled. Approved ones can also be cancelled
          to free up your balance.
        </p>

        {apps.rows.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="No applications yet"
              description="Use Apply for leave to submit your first request."
            />
          </div>
        ) : (
          <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apps.rows.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <Badge variant="secondary">{a.leaveType.code}</Badge>
                      {!a.leaveType.isPaid ? (
                        <Badge variant="outline" className="ml-1 text-[10px]">unpaid</Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(a.fromDate)}
                      {a.fromDate.getTime() !== a.toDate.getTime() ? (
                        <> → {formatDate(a.toDate)}</>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{a.daysCount}</TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground" title={a.reason}>
                      {a.reason}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[a.status]}>{a.status}</Badge>
                      {a.rejectionReason ? (
                        <p className="mt-0.5 text-[10px] text-muted-foreground" title={a.rejectionReason}>
                          {a.rejectionReason}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">
                      {a.status === "PENDING" || a.status === "APPROVED" ? (
                        <CancelOwnLeaveButton id={a.id} />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
