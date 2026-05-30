import { FingerprintIcon, LogInIcon, LogOutIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { requireRole } from "@/server/auth/guard";
import { getStaffByUserId } from "@/server/staff/service";
import {
  listPunchesForStaff,
  summarisePunchesForDay,
} from "@/server/punch/service";
import { getShiftForStaffOnDate } from "@/server/shift/service";
import { PunchButtons } from "./punch-buttons";

export const dynamic = "force-dynamic";

function fmtTime(d: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default async function TeacherPunchPage() {
  const session = await requireRole(["TEACHER"]);
  const staff = await getStaffByUserId(session.user.id);

  if (!staff) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Punch in / out"
          crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Punch" }]}
        />
        <EmptyState
          icon={FingerprintIcon}
          title="No staff profile linked"
          description="Your user account isn't linked to a staff record. Ask admin to set this up."
        />
      </div>
    );
  }

  const today = new Date();
  const todayStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  const [punches, assignment] = await Promise.all([
    listPunchesForStaff(staff.id, today),
    getShiftForStaffOnDate(staff.id, todayStart),
  ]);

  const summary = await summarisePunchesForDay(punches.map((p) => ({ type: p.type, timestamp: p.timestamp })));

  // Allow one IN followed by one OUT, then no more punches today
  const hasIn = punches.some((p) => p.type === "IN");
  const hasOut = punches.some((p) => p.type === "OUT");
  const canPunchIn = !hasIn;
  const canPunchOut = hasIn && !hasOut;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Punch in / out"
        description={`${new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(today)}`}
        crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Punch" }]}
      />

      {assignment?.shift ? (
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Today's shift</p>
              <p className="mt-1 text-base font-semibold">
                {assignment.shift.name} · {assignment.shift.startTime} → {assignment.shift.endTime}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Grace: {assignment.shift.graceMinutes} min
              </p>
            </div>
            <Badge>{assignment.shift.code}</Badge>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">
              No shift assigned for today. Punch is still allowed but late-mark won't be calculated.
            </p>
          </CardContent>
        </Card>
      )}

      <PunchButtons canPunchIn={canPunchIn} canPunchOut={canPunchOut} />

      <Card>
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold">Today</h3>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">First IN</p>
              <p className="mt-1 text-base font-semibold">{summary.firstIn ?? "—"}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Last OUT</p>
              <p className="mt-1 text-base font-semibold">{summary.lastOut ?? "—"}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Worked</p>
              <p className="mt-1 text-base font-semibold">
                {summary.workedMinutes !== null ? `${Math.floor(summary.workedMinutes / 60)}h ${summary.workedMinutes % 60}m` : "—"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {punches.length > 0 ? (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {punches.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 px-6 py-3">
                <div className="flex items-center gap-2 text-sm">
                  {p.type === "IN" ? (
                    <LogInIcon className="size-4 text-emerald-600" />
                  ) : (
                    <LogOutIcon className="size-4 text-rose-600" />
                  )}
                  <span className="font-medium">{p.type}</span>
                </div>
                <span className="text-sm tabular-nums">{fmtTime(p.timestamp)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
