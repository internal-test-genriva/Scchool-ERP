"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { UserMinusIcon } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { separateStudentAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export function SeparateForm({ students }: { students: StudentOpt[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [studentId, setStudentId] = useState("");
  const [reason, setReason] = useState("TC");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [dest, setDest] = useState("");
  const [tcIssued, setTcIssued] = useState(false);
  const [feesCleared, setFeesCleared] = useState(false);

  const list = useMemo(() => students.slice(0, 1500), [students]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("separationReason", reason);
    fd.set("separationDate", date);
    fd.set("separationNotes", notes);
    fd.set("destinationSchool", dest);
    if (tcIssued) fd.set("tcIssued", "true");
    if (feesCleared) fd.set("feesCleared", "true");
    startTransition(async () => {
      const r = await separateStudentAction(fd);
      if (r.ok) {
        toast.success("Student marked as left");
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
        <Button>
          <UserMinusIcon className="size-4" /> Mark as left
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Mark student as left</SheetTitle>
          <SheetDescription>
            Captures separation reason, date and clearance flags. Student will be marked INACTIVE
            (or ALUMNI for graduates).
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent>
                {list.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} · {s.admissionNo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Select value={reason} onValueChange={(v) => setReason(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="TC">Transfer Certificate</SelectItem>
                  <SelectItem value="DROPOUT">Dropout</SelectItem>
                  <SelectItem value="TRANSFER">Transferred to another school</SelectItem>
                  <SelectItem value="GRADUATED">Graduated</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Effective date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Destination school</Label>
            <Input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="If transferred out" />
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={tcIssued} onCheckedChange={(v) => setTcIssued(v === true)} />
              TC issued
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={feesCleared} onCheckedChange={(v) => setFeesCleared(v === true)} />
              Fees cleared
            </label>
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
          </div>

          <SheetFooter className="mt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Mark as left"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
