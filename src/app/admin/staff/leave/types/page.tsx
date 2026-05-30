import { PlusIcon, PalmtreeIcon } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { listLeaveTypes } from "@/server/leave-type/service";
import { LeaveTypeForm } from "./leave-type-form";
import { LeaveTypeRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const COLOR_BG: Record<string, string> = {
  blue:    "bg-blue-500",
  emerald: "bg-emerald-500",
  amber:   "bg-amber-500",
  rose:    "bg-rose-500",
  violet:  "bg-violet-500",
  cyan:    "bg-cyan-500",
  pink:    "bg-pink-500",
};

export default async function LeaveTypesPage() {
  const types = await listLeaveTypes();

  return (
    <>
      <PageHeader
        title="Leave types"
        description="Categories of leave staff can apply for. Define paid/unpaid, colour, and sort order."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { href: "/admin/staff/leave", label: "Leave" },
          { label: "Types" },
        ]}
        actions={
          <LeaveTypeForm
            mode="create"
            trigger={
              <Button>
                <PlusIcon className="size-4" />
                New type
              </Button>
            }
          />
        }
      />

      {types.length === 0 ? (
        <EmptyState
          icon={PalmtreeIcon}
          title="No leave types yet"
          description="Add types like Casual Leave (CL), Sick Leave (SL), Paid Leave (PL)."
          action={
            <LeaveTypeForm
              mode="create"
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  New type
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
                <TableHead>Type</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Applications</TableHead>
                <TableHead>Assignments</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {types.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "inline-block size-3 rounded-full",
                          COLOR_BG[t.color] ?? "bg-zinc-500",
                        )}
                      />
                      <span className="font-medium">{t.name}</span>
                    </div>
                    {t.description ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {t.code}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {t.isPaid ? (
                      <Badge variant="default">Paid</Badge>
                    ) : (
                      <Badge variant="outline">Unpaid</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{t._count.applications}</TableCell>
                  <TableCell className="text-muted-foreground">{t._count.assignments}</TableCell>
                  <TableCell>
                    {t.active ? (
                      <Badge variant="default">Active</Badge>
                    ) : (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <LeaveTypeRowActions
                      leaveType={{
                        id: t.id,
                        name: t.name,
                        code: t.code,
                        description: t.description,
                        color: t.color,
                        isPaid: t.isPaid,
                        sortOrder: t.sortOrder,
                        active: t.active,
                      }}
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
