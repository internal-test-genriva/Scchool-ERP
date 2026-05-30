import { PlusIcon, ClockIcon } from "lucide-react";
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
import { cn } from "@/lib/utils";
import {
  listShifts,
  getAssignmentsForDate,
} from "@/server/shift/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { initials } from "@/lib/format";
import { ShiftForm } from "./shift-form";
import { ShiftRowActions } from "./shift-row-actions";
import { BulkAssignForm } from "./bulk-assign-form";
import { DateJump } from "@/components/date-jump";

export const dynamic = "force-dynamic";

type Search = { date?: string };

const COLOR_DOT: Record<string, string> = {
  blue:    "bg-blue-500",
  emerald: "bg-emerald-500",
  amber:   "bg-amber-500",
  rose:    "bg-rose-500",
  violet:  "bg-violet-500",
  cyan:    "bg-cyan-500",
  pink:    "bg-pink-500",
};

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export default async function ShiftsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();

  const [shifts, assignments, staff] = await Promise.all([
    listShifts(),
    getAssignmentsForDate(new Date(`${date}T00:00:00.000Z`)),
    listAllStaffBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Shifts"
        description="Shift templates and per-day assignments. Drives punch late-mark calculation."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Shifts" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <BulkAssignForm
              staff={staff}
              shifts={shifts.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, code: s.code }))}
            />
            <ShiftForm mode="create" trigger={<Button><PlusIcon className="size-4" />New shift</Button>} />
          </div>
        }
      />

      <section>
        <h2 className="text-sm font-semibold">Shift templates</h2>
        {shifts.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={ClockIcon}
              title="No shifts defined"
              description="Create shifts like Morning, Afternoon, Evening, then bulk-assign them to staff."
            />
          </div>
        ) : (
          <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Shift</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Timing</TableHead>
                  <TableHead className="text-right">Grace</TableHead>
                  <TableHead className="text-right">Assignments</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {shifts.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={cn("inline-block size-3 rounded-full", COLOR_DOT[s.color] ?? "bg-zinc-500")} />
                        <span className="font-medium">{s.name}</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="secondary" className="font-mono text-[10px]">{s.code}</Badge></TableCell>
                    <TableCell className="tabular-nums">{s.startTime} → {s.endTime}</TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{s.graceMinutes} min</TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{s._count.assignments}</TableCell>
                    <TableCell>
                      {s.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <ShiftRowActions shift={{
                        id: s.id, name: s.name, code: s.code,
                        startTime: s.startTime, endTime: s.endTime,
                        graceMinutes: s.graceMinutes, color: s.color,
                        active: s.active, notes: s.notes,
                      }} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Assignments for {date}</h2>
          <DateJump defaultDate={date} basePath="/admin/staff/shifts" />
        </div>
        {assignments.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="No assignments for this date"
              description="Use Bulk assign to allocate shifts."
            />
          </div>
        ) : (
          <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Staff</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>Timing</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((a) => {
                  const name = `${a.staff.firstName} ${a.staff.lastName}`;
                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="size-7">
                            {a.staff.photoUrl ? <AvatarImage src={a.staff.photoUrl} alt={name} /> : null}
                            <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{name}</p>
                            <p className="text-xs text-muted-foreground">{a.staff.employeeNo}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={cn("inline-block size-2 rounded-full", COLOR_DOT[a.shift.color] ?? "bg-zinc-500")} />
                          {a.shift.name}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">{a.shift.startTime} → {a.shift.endTime}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{a.notes ?? "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}
