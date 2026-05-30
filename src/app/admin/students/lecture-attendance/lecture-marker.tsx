"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CheckIcon, XIcon, ClockIcon, ShieldIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { bulkMarkLectureAction } from "./actions";

type Status = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

type Row = {
  studentId: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
  rollNo: string | null;
  photoUrl: string | null;
  initialStatus: Status | null;
  initialRemark: string | null;
};

const STATUS_BTN: Record<Status, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  PRESENT: { label: "P", color: "bg-emerald-600 text-white", icon: CheckIcon },
  ABSENT:  { label: "A", color: "bg-rose-600 text-white",    icon: XIcon },
  LATE:    { label: "L", color: "bg-amber-600 text-white",   icon: ClockIcon },
  EXCUSED: { label: "E", color: "bg-violet-600 text-white",  icon: ShieldIcon },
};

export function LectureMarker({
  sectionId,
  subjectId,
  date,
  periodNumber,
  rows,
}: {
  sectionId: string;
  subjectId: string | null;
  date: string;
  periodNumber: number;
  rows: Row[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<Record<string, { status: Status | null; remark: string }>>(
    Object.fromEntries(rows.map((r) => [r.studentId, { status: r.initialStatus, remark: r.initialRemark ?? "" }])),
  );

  function setStatus(id: string, status: Status) {
    setState((prev) => ({ ...prev, [id]: { ...prev[id], status } }));
  }
  function setRemark(id: string, remark: string) {
    setState((prev) => ({ ...prev, [id]: { ...prev[id], remark } }));
  }
  function markAll(status: Status) {
    setState((prev) => {
      const next: typeof prev = {};
      for (const id of Object.keys(prev)) {
        next[id] = { ...prev[id], status };
      }
      return next;
    });
  }

  function save() {
    const out = rows
      .filter((r) => state[r.studentId].status)
      .map((r) => ({
        studentId: r.studentId,
        status: state[r.studentId].status!,
        remark: state[r.studentId].remark.trim() || null,
      }));
    if (out.length === 0) {
      toast.warning("Mark at least one student before saving");
      return;
    }
    const fd = new FormData();
    fd.set("sectionId", sectionId);
    if (subjectId) fd.set("subjectId", subjectId);
    fd.set("date", date);
    fd.set("periodNumber", String(periodNumber));
    fd.set("rows", JSON.stringify(out));

    startTransition(async () => {
      const r = await bulkMarkLectureAction(fd);
      if (r.ok) {
        toast.success(`Marked ${r.marked} student${r.marked === 1 ? "" : "s"}`);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  const markedCount = Object.values(state).filter((s) => s.status).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Quick mark all:</span>
          <Button size="sm" variant="outline" onClick={() => markAll("PRESENT")}>All P</Button>
          <Button size="sm" variant="outline" onClick={() => markAll("ABSENT")}>All A</Button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground">{markedCount}/{rows.length} marked</span>
          <Button onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save attendance"}
          </Button>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        {rows.map((r) => {
          const cur = state[r.studentId].status;
          const remark = state[r.studentId].remark;
          const name = `${r.firstName} ${r.lastName}`;
          return (
            <div key={r.studentId} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
              <Avatar className="size-9 shrink-0">
                {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={name} /> : null}
                <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {r.admissionNo}{r.rollNo ? ` · Roll ${r.rollNo}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as Status[]).map((s) => {
                  const cfg = STATUS_BTN[s];
                  const Icon = cfg.icon;
                  const active = cur === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(r.studentId, s)}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-md border border-border text-xs font-semibold transition-colors",
                        active ? cfg.color : "bg-muted text-muted-foreground hover:bg-accent",
                      )}
                      title={s}
                    >
                      <Icon className="size-3.5" />
                    </button>
                  );
                })}
              </div>
              <Input
                placeholder="Remark"
                value={remark}
                onChange={(e) => setRemark(r.studentId, e.target.value)}
                className="hidden h-8 w-32 text-xs lg:block"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
