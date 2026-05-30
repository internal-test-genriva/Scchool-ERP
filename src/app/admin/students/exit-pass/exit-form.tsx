"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { DoorOpenIcon } from "lucide-react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createExitPassAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export function ExitPassForm({
  students, defaultDate,
}: { students: StudentOpt[]; defaultDate: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [studentId, setStudentId] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [outTime, setOutTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [expectedReturnTime, setExpectedReturnTime] = useState("");
  const [reason, setReason] = useState("");
  const [pickupBy, setPickupBy] = useState("");
  const [pickupContact, setPickupContact] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("date", date);
    fd.set("outTime", outTime);
    fd.set("expectedReturnTime", expectedReturnTime);
    fd.set("reason", reason);
    fd.set("pickupBy", pickupBy);
    fd.set("pickupContact", pickupContact);
    startTransition(async () => {
      const r = await createExitPassAction(fd);
      if (r.ok) {
        toast.success("Exit pass created");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button><DoorOpenIcon className="size-4" />New exit pass</Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>New exit pass</SheetTitle>
          <SheetDescription>For early go / temporary out-of-school. An approver acts on it before the student leaves.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent>
                {students.slice(0, 1500).map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName} · {s.admissionNo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Out time</Label>
              <Input type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Expected back</Label>
              <Input type="time" value={expectedReturnTime} onChange={(e) => setExpectedReturnTime(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Pickup by</Label>
              <Input value={pickupBy} onChange={(e) => setPickupBy(e.target.value)} placeholder="Father / mother / driver" />
            </div>
            <div className="space-y-1.5">
              <Label>Contact</Label>
              <Input value={pickupContact} onChange={(e) => setPickupContact(e.target.value)} placeholder="Phone number" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Create"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
