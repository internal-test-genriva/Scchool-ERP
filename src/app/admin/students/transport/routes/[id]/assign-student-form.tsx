"use client";

import { useState, useTransition, useMemo } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { assignStudentAction } from "../../actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };
type StopOpt = { id: string; name: string; farePaise: number };

export function AssignStudentForm({
  routeId,
  stops,
  students,
  trigger,
}: {
  routeId: string;
  stops: StopOpt[];
  students: StudentOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [studentId, setStudentId] = useState("");
  const [stopId, setStopId] = useState(stops[0]?.id ?? "");
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fareRupees, setFareRupees] = useState<number>(stops[0]?.farePaise ? stops[0].farePaise / 100 : 0);
  const [notes, setNotes] = useState("");

  const stop = useMemo(() => stops.find((s) => s.id === stopId), [stopId, stops]);

  function pickStop(id: string) {
    setStopId(id);
    const s = stops.find((x) => x.id === id);
    if (s) setFareRupees(s.farePaise / 100);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    if (!stopId) { toast.error("Pick a stop"); return; }
    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("routeId", routeId);
    fd.set("stopId", stopId);
    fd.set("fromDate", fromDate);
    fd.set("monthlyFareRupees", String(fareRupees));
    fd.set("notes", notes);
    startTransition(async () => {
      const r = await assignStudentAction(fd);
      if (r.ok) {
        toast.success("Student assigned to route");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Assign student to route</SheetTitle>
          <SheetDescription>Pick a student and the stop they board at.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent>
                {students.slice(0, 1500).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} · {s.admissionNo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Stop</Label>
              <Select value={stopId} onValueChange={(v) => pickStop(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {stops.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>From date</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Monthly fare (₹)</Label>
            <Input
              type="number"
              min={0}
              step={50}
              value={fareRupees}
              onChange={(e) => setFareRupees(Number(e.target.value))}
            />
            {stop ? (
              <p className="text-xs text-muted-foreground">
                Default for {stop.name} is ₹{(stop.farePaise / 100).toLocaleString("en-IN")}.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Assigning…" : "Assign"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
