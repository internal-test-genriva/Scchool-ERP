"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ArrowRightLeftIcon } from "lucide-react";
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
import { createTransferAction } from "./actions";
import type { SectionBrief } from "@/server/class-section/service";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export function TransferForm({
  students,
  sections,
}: {
  students: StudentOpt[];
  sections: SectionBrief[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [studentId, setStudentId] = useState("");
  const [kind, setKind] = useState("SECTION_CHANGE");
  const [toSectionId, setToSectionId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [approvedBy, setApprovedBy] = useState("");

  const needsSection = kind === "SECTION_CHANGE" || kind === "CLASS_CHANGE";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    if (needsSection && !toSectionId) { toast.error("Pick a destination section"); return; }

    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("kind", kind);
    if (needsSection) fd.set("toSectionId", toSectionId);
    fd.set("effectiveDate", date);
    fd.set("reason", reason);
    fd.set("notes", notes);
    fd.set("approvedBy", approvedBy);

    startTransition(async () => {
      const r = await createTransferAction(fd);
      if (r.ok) {
        toast.success("Transfer recorded");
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
          <ArrowRightLeftIcon className="size-4" /> New transfer
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>New student transfer</SheetTitle>
          <SheetDescription>
            Section / class change updates active enrollment. External transfer marks student as left.
          </SheetDescription>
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
              <Label>Kind</Label>
              <Select value={kind} onValueChange={(v) => setKind(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SECTION_CHANGE">Section change</SelectItem>
                  <SelectItem value="CLASS_CHANGE">Class change</SelectItem>
                  <SelectItem value="YEAR_PROMOTION">Year promotion</SelectItem>
                  <SelectItem value="EXTERNAL_TRANSFER">Transfer out</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Effective date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          {needsSection ? (
            <div className="space-y-1.5">
              <Label>To section</Label>
              <Select value={toSectionId} onValueChange={(v) => setToSectionId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select destination section" /></SelectTrigger>
                <SelectContent>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Parent request, performance, etc." />
          </div>

          <div className="space-y-1.5">
            <Label>Approved by</Label>
            <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} placeholder="Principal name" />
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save transfer"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
