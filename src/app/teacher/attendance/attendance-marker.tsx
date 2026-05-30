"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CheckIcon, ClockIcon, ShieldCheckIcon, XIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { saveAttendanceAction } from "./actions";

type Status = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

type Row = {
  studentId: string;
  admissionNo: string;
  rollNo: string | null;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  status: Status | null;
};

const statusButtons: {
  status: Status;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  { status: "PRESENT", short: "P", icon: CheckIcon,        activeClass: "bg-emerald-600 text-white hover:bg-emerald-600" },
  { status: "ABSENT",  short: "A", icon: XIcon,            activeClass: "bg-rose-600 text-white hover:bg-rose-600" },
  { status: "LATE",    short: "L", icon: ClockIcon,        activeClass: "bg-amber-500 text-white hover:bg-amber-500" },
  { status: "EXCUSED", short: "E", icon: ShieldCheckIcon,  activeClass: "bg-indigo-600 text-white hover:bg-indigo-600" },
];

export function AttendanceMarker({
  sectionId,
  sectionLabel,
  date,
  initialRows,
}: {
  sectionId: string;
  sectionLabel: string;
  date: string; // YYYY-MM-DD
  initialRows: Row[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [pending, startTransition] = useTransition();

  function setStatus(studentId: string, status: Status) {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r)),
    );
  }

  function setAll(status: Status) {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
  }

  const counts = useMemo(() => {
    const c = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0, UNMARKED: 0 };
    for (const r of rows) {
      if (r.status) c[r.status]++;
      else c.UNMARKED++;
    }
    return c;
  }, [rows]);

  function save() {
    const toSave = rows.filter((r) => r.status !== null);
    if (toSave.length === 0) {
      toast.error("Mark at least one student first");
      return;
    }
    startTransition(async () => {
      const result = await saveAttendanceAction({
        sectionId,
        date,
        records: toSave.map((r) => ({
          studentId: r.studentId,
          status: r.status as Status,
        })),
      });
      if (result.ok) {
        toast.success(`Saved ${result.saved} students`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{sectionLabel}</Badge>
            <Badge variant="outline">{date}</Badge>
            <span className="text-xs text-muted-foreground">
              {rows.length} students
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge className="bg-emerald-600 text-white">{counts.PRESENT} P</Badge>
            <Badge className="bg-rose-600 text-white">{counts.ABSENT} A</Badge>
            <Badge className="bg-amber-500 text-white">{counts.LATE} L</Badge>
            <Badge className="bg-indigo-600 text-white">{counts.EXCUSED} E</Badge>
            <Badge variant="outline">{counts.UNMARKED} unmarked</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Quick mark all:</span>
        {statusButtons.map((b) => (
          <Button
            key={b.status}
            size="sm"
            variant="outline"
            onClick={() => setAll(b.status)}
          >
            <b.icon className="size-3.5" />
            {b.status}
          </Button>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <ul className="divide-y divide-border">
          {rows.map((r) => {
            const name = `${r.firstName} ${r.lastName}`;
            return (
              <li
                key={r.studentId}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:gap-4 sm:px-4"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar className="size-9">
                    {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={name} /> : null}
                    <AvatarFallback className="text-[11px]">
                      {initials(name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.rollNo ? `Roll ${r.rollNo} · ` : ""}
                      {r.admissionNo}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {statusButtons.map((b) => {
                    const active = r.status === b.status;
                    return (
                      <Button
                        key={b.status}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        className={cn(
                          "min-w-[3.5rem] gap-1",
                          active && b.activeClass,
                        )}
                        onClick={() => setStatus(r.studentId, b.status)}
                        aria-pressed={active}
                      >
                        <b.icon className="size-3.5" />
                        {b.short}
                      </Button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sticky bottom-3 z-20 flex justify-end">
        <Button size="lg" disabled={pending} onClick={save}>
          {pending ? "Saving…" : `Save attendance`}
        </Button>
      </div>
    </div>
  );
}
