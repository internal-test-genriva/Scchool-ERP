import { PlusIcon, BuildingIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listDepartmentsWithCounts } from "@/server/department/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { DepartmentForm } from "./department-form";
import { DepartmentRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const [departments, staff] = await Promise.all([
    listDepartmentsWithCounts(),
    listAllStaffBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Departments"
        description="Group staff by org structure (Mathematics, Science, Admin, etc.)."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Departments" },
        ]}
        actions={
          <DepartmentForm
            mode="create"
            staff={staff}
            trigger={
              <Button>
                <PlusIcon className="size-4" />
                New department
              </Button>
            }
          />
        }
      />

      {departments.length === 0 ? (
        <EmptyState
          icon={BuildingIcon}
          title="No departments yet"
          description="Create departments to group staff for reporting, payroll, and access control."
          action={
            <DepartmentForm
              mode="create"
              staff={staff}
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  New department
                </Button>
              }
            />
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Head</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {d.code}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {d.head ? (
                      <span>
                        {d.head.firstName} {d.head.lastName}
                        <span className="ml-1 text-xs text-muted-foreground">
                          {d.head.employeeNo}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{d.memberCount}</Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                    {d.description ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DepartmentRowActions
                      department={{
                        id: d.id,
                        name: d.name,
                        code: d.code,
                        description: d.description,
                        headId: d.head?.id ?? null,
                      }}
                      staff={staff}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
