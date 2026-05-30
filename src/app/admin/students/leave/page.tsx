import { PalmtreeIcon, ClockIcon, CheckCircleIcon, XCircleIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { FilterSelect } from "@/components/filter-select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listLeaveApplications, leaveStats } from "@/server/student-leave/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { initials, formatDate } from "@/lib/format";
import { ApplyLeaveForm } from "./apply-form";
import { LeaveRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { status?: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" };

export default async function StudentLeavePage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [rows, stats, students] = await Promise.all([
    listLeaveApplications({ status: sp.status }),
    leaveStats(),
    listAllStudentsBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Student leave"
        description="Parent-applied / admin-applied leave. Approval auto-marks attendance as EXCUSED for the range."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Leave" },
        ]}
        actions={<ApplyLeaveForm students={students} />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Pending" value={stats.pending} icon={ClockIcon} />
        <StatCard label="Approved" value={stats.approved} icon={CheckCircleIcon} />
        <StatCard label="Rejected" value={stats.rejected} icon={XCircleIcon} />
      </div>

      <FilterSelect
        param="status"
        placeholder="All statuses"
        options={[
          { value: "PENDING", label: "Pending" },
          { value: "APPROVED", label: "Approved" },
          { value: "REJECTED", label: "Rejected" },
          { value: "CANCELLED", label: "Cancelled" },
        ]}
      />

      {rows.length === 0 ? (
        <EmptyState icon={PalmtreeIcon} title="No applications" description="Use Apply leave to file one for a student." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Student</TableHead>
                <TableHead>From → To</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Applied by</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const name = `${r.student.firstName} ${r.student.lastName}`;
                const enrol = r.student.enrollments[0];
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {r.student.photoUrl ? <AvatarImage src={r.student.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">
                            {r.student.admissionNo}{enrol ? ` · ${enrol.section.class.name} ${enrol.section.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {formatDate(r.fromDate)} → {formatDate(r.toDate)}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">{r.daysCount}</TableCell>
                    <TableCell className="max-w-sm text-sm text-muted-foreground">
                      <p className="line-clamp-2">{r.reason}</p>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.appliedByName ?? r.appliedBy ?? "—"}
                    </TableCell>
                    <TableCell>
                      {r.status === "PENDING" ? (
                        <Badge variant="outline">Pending</Badge>
                      ) : r.status === "APPROVED" ? (
                        <Badge>Approved</Badge>
                      ) : r.status === "REJECTED" ? (
                        <Badge variant="destructive">Rejected</Badge>
                      ) : (
                        <Badge variant="secondary">Cancelled</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <LeaveRowActions id={r.id} status={r.status} />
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
