import { PlusIcon, ClipboardListIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DutyStatus, DutyType } from "@prisma/client";
import {
  DUTY_STATUSES,
  DUTY_TYPES,
  listDuties,
} from "@/server/duty/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { formatDate, initials } from "@/lib/format";
import { DutyForm } from "./duty-form";
import { DutyRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { status?: string; type?: string; q?: string };

const TYPE_LABEL: Record<string, string> = {
  EXAM_INVIGILATION: "Exam invigilation",
  EVENT: "Event",
  SUBSTITUTION: "Substitution",
  OTHER: "Other",
};

const STATUS_VARIANT: Record<DutyStatus, "default" | "secondary" | "outline" | "destructive"> = {
  PLANNED: "secondary",
  COMPLETED: "outline",
  CANCELLED: "destructive",
};

export default async function DutiesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const validStatus = (DUTY_STATUSES as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as DutyStatus)
    : undefined;
  const validType = (DUTY_TYPES as readonly string[]).includes(sp.type ?? "")
    ? (sp.type as DutyType)
    : undefined;

  const [duties, staff] = await Promise.all([
    listDuties({ status: validStatus, type: validType, q: sp.q }),
    listAllStaffBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Assign duty"
        description="Exam invigilation, event duty, substitute teacher allocation. Time clashes are flagged when you create."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Duties" },
        ]}
        actions={
          <DutyForm
            staff={staff}
            trigger={<Button><PlusIcon className="size-4" />New duty</Button>}
          />
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput placeholder="Search by title, location or notes" />
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            param="type"
            placeholder="All types"
            options={DUTY_TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] ?? t }))}
          />
          <FilterSelect
            param="status"
            placeholder="All statuses"
            options={DUTY_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>
      </div>

      {duties.length === 0 ? (
        <EmptyState
          icon={ClipboardListIcon}
          title="No duties match your filters"
          description="Use New duty to schedule exam invigilation, event duty, or substitute teacher assignments."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Duty</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>When</TableHead>
                <TableHead>Where</TableHead>
                <TableHead>Staff</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {duties.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <p className="font-medium">{d.title}</p>
                    {d.notes ? (
                      <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground" title={d.notes}>
                        {d.notes}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[10px]">
                      {TYPE_LABEL[d.type] ?? d.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    <p>{formatDate(d.date)}</p>
                    {d.startTime ? (
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {d.startTime}{d.endTime ? ` – ${d.endTime}` : ""}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{d.location ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex -space-x-1.5">
                      {d.assignments.slice(0, 4).map((a) => {
                        const name = `${a.staff.firstName} ${a.staff.lastName}`;
                        return (
                          <Avatar key={a.id} className="size-7 ring-2 ring-card" title={name}>
                            {a.staff.photoUrl ? <AvatarImage src={a.staff.photoUrl} alt={name} /> : null}
                            <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                          </Avatar>
                        );
                      })}
                      {d.assignments.length > 4 ? (
                        <div className="flex size-7 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-medium">
                          +{d.assignments.length - 4}
                        </div>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[d.status]}>{d.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DutyRowActions id={d.id} status={d.status} />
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
