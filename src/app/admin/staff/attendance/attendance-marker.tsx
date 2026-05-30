"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  CheckCircle2Icon,
  XCircleIcon,
  ClockIcon,
  PalmtreeIcon,
  SunIcon,
  SaveIcon,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { bulkMarkStaffAction } from "./actions";

type Status = "PRESENT" | "ABSENT" | "HALF_DAY" | "ON_LEAVE" | "HOLIDAY";

export type StaffRow = {
  staffId: string;
  employeeNo: string;
  firstName: string;
  lastName: string;
  designation: string;
  photoUrl: string | null;
  departmentName: string | null;
  status: Status | null;
  checkIn: string | null;
  checkOut: string | null;
};

const STATUSES: { value: Status; label: string; icon: React.ComponentType<{ className?: string }>; color: string }[] = [
  { value: "PRESENT", label: "Present", icon: CheckCircle2Icon, color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" },
  { value: "ABSENT", label: "Absent", icon: XCircleIcon, color: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20" },
  { value: "HALF_DAY", label: "Half day", icon: ClockIcon, color: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20" },
  { value: "ON_LEAVE", label: "Leave", icon: PalmtreeIcon, color: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20" },
  { value: "HOLIDAY", label: "Holiday", icon: SunIcon, color: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/20" },
];

export function StaffAttendanceMarker({
  date,
  initialRows,
}: {
  date: string;
  initialRows: StaffRow[];
}) {
  const [rows, setRows] = useState(initialRows);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();

  const tallies = useMemo(() => {
    const t = { PRESENT: 0, ABSENT: 0, HALF_DAY: 0, ON_LEAVE: 0, HOLIDAY: 0, UNMARKED: 0 };
    for (const r of rows) {
      if (r.status) t[r.status]++;
      else t.UNMARKED++;
    }
    return t;
  }, [rows]);

  function setStatus(staffId: string, status: Status) {
    setRows((prev) =>
      prev.map((r) => (r.staffId === staffId ? { ...r, status } : r)),
    );
    setDirty(true);
  }

  function markAll(status: Status) {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
    setDirty(true);
  }

  function handleSave() {
    const records = rows
      .filter((r) => r.status !== null)
      .map((r) => ({
        staffId: r.staffId,
        status: r.status as Status,
        checkIn: r.checkIn ?? undefined,
        checkOut: r.checkOut ?? undefined,
      }));

    if (records.length === 0) {
      toast.error("Mark at least one staff member.");
      return;
    }

    startTransition(async () => {
      const r = await bulkMarkStaffAction({ date, records });
      if (r.ok) {
        toast.success(`Saved attendance for ${r.count} staff`);
        setDirty(false);
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {STATUSES.map((s) => {
            const count = tallies[s.value];
            return (
              <Badge
                key={s.value}
                variant="outline"
                className={cn("gap-1.5 border", s.color)}
              >
                <s.icon className="size-3" />
                {s.label}: {count}
              </Badge>
            );
          })}
          {tallies.UNMARKED > 0 ? (
            <Badge variant="secondary">Unmarked: {tallies.UNMARKED}</Badge>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => markAll("PRESENT")}
            disabled={pending}
          >
            Mark all present
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => markAll("HOLIDAY")}
            disabled={pending}
          >
            Mark all holiday
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={pending || !dirty}
          >
            <SaveIcon className="size-3.5" />
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {rows.map((r) => {
          const name = `${r.firstName} ${r.lastName}`;
          return (
            <div
              key={r.staffId}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <Avatar className="size-9">
                  {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={name} /> : null}
                  <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.employeeNo} · {r.designation}
                    {r.departmentName ? ` · ${r.departmentName}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((s) => {
                  const active = r.status === s.value;
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setStatus(r.staffId, s.value)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? s.color
                          : "border-border text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <Icon className="size-3" />
                      <span className="hidden sm:inline">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
