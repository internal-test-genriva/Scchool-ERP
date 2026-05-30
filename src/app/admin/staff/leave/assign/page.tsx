import { PlusIcon, ScaleIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listAssignments } from "@/server/leave-assignment/service";
import { listLeaveTypes } from "@/server/leave-type/service";
import {
  listAllStaffBrief,
  listDesignations,
} from "@/server/staff/service";
import { listDepartmentsBrief } from "@/server/department/service";
import { initials } from "@/lib/format";
import { SingleAssignForm } from "./single-form";
import { BulkAssignForm } from "./bulk-form";
import { YearPicker } from "./year-picker";
import { DeleteAssignmentButton } from "./delete-button";

export const dynamic = "force-dynamic";

type Search = { year?: string };

export default async function AssignPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const year = Number(sp.year) || new Date().getFullYear();

  const [rows, leaveTypes, staff, departments, designations] = await Promise.all([
    listAssignments({ year }),
    listLeaveTypes({ activeOnly: true }),
    listAllStaffBrief(),
    listDepartmentsBrief(),
    listDesignations(),
  ]);

  return (
    <>
      <PageHeader
        title="Leave quotas"
        description={`Allocated days per staff for ${year}.`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { href: "/admin/staff/leave", label: "Leave" },
          { label: "Assign" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <YearPicker year={year} basePath="/admin/staff/leave/assign" />
            <BulkAssignForm
              leaveTypes={leaveTypes}
              departments={departments}
              designations={designations}
              defaultYear={year}
            />
            <SingleAssignForm
              staff={staff}
              leaveTypes={leaveTypes}
              defaultYear={year}
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  Assign
                </Button>
              }
            />
          </div>
        }
      />

      {leaveTypes.length === 0 ? (
        <EmptyState
          icon={ScaleIcon}
          title="No leave types defined"
          description="Create at least one leave type before assigning quotas."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ScaleIcon}
          title="No quotas assigned for this year"
          description="Use Bulk assign to give everyone a baseline, or Assign for one staff at a time."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Leave type</TableHead>
                <TableHead className="text-right">Allocated</TableHead>
                <TableHead className="text-right">Carry-forward</TableHead>
                <TableHead>Notes</TableHead>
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
                          <p className="text-xs text-muted-foreground">
                            {r.staff.employeeNo}
                            {r.staff.department?.name ? ` · ${r.staff.department.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{r.leaveType.name}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{r.allocated}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {r.carryForwardFromPrevious || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.notes ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <DeleteAssignmentButton id={r.id} label={`${name} · ${r.leaveType.name}`} />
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
