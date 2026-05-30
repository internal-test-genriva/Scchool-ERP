"use client";

import { useState, useTransition } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createRemarkAction, updateRemarkAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export type RemarkFormValues = {
  id?: string;
  studentId?: string;
  type?: string;
  subject?: string;
  title?: string;
  message?: string;
  date?: Date | string;
  isPrivate?: boolean;
  parentNotified?: boolean;
  followUpOn?: Date | string | null;
};

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function RemarkForm({
  remark, students, trigger,
}: {
  remark?: RemarkFormValues;
  students: StudentOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = remark?.id ? "edit" : "create";

  const [studentId, setStudentId] = useState(remark?.studentId ?? "");
  const [type, setType] = useState(remark?.type ?? "NEUTRAL");
  const [subject, setSubject] = useState(remark?.subject ?? "BEHAVIOR");
  const [isPrivate, setIsPrivate] = useState(remark?.isPrivate ?? false);
  const [parentNotified, setParentNotified] = useState(remark?.parentNotified ?? false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("studentId", studentId);
    fd.set("type", type);
    fd.set("subject", subject);
    fd.set("isPrivate", isPrivate ? "true" : "false");
    fd.set("parentNotified", parentNotified ? "true" : "false");
    startTransition(async () => {
      const r =
        mode === "create"
          ? await createRemarkAction(fd)
          : await updateRemarkAction(remark!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Remark recorded" : "Updated");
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
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "Add remark" : "Edit remark"}</SheetTitle>
          <SheetDescription>Private remarks are visible only to staff.</SheetDescription>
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
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "NEUTRAL")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="POSITIVE">Positive</SelectItem>
                  <SelectItem value="NEUTRAL">Neutral</SelectItem>
                  <SelectItem value="CONCERN">Concern</SelectItem>
                  <SelectItem value="DISCIPLINARY">Disciplinary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={(v) => setSubject(v ?? "BEHAVIOR")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACADEMIC">Academic</SelectItem>
                  <SelectItem value="BEHAVIOR">Behavior</SelectItem>
                  <SelectItem value="ATTENDANCE">Attendance</SelectItem>
                  <SelectItem value="HOMEWORK">Homework</SelectItem>
                  <SelectItem value="PARTICIPATION">Participation</SelectItem>
                  <SelectItem value="HEALTH">Health</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input name="date" type="date" defaultValue={toDateInput(remark?.date) || new Date().toISOString().slice(0, 10)} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={remark?.title ?? ""} required placeholder="Disrupting class on Monday" />
          </div>

          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea name="message" rows={5} defaultValue={remark?.message ?? ""} required />
          </div>

          <div className="space-y-1.5">
            <Label>Follow-up on</Label>
            <Input name="followUpOn" type="date" defaultValue={toDateInput(remark?.followUpOn)} />
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isPrivate} onCheckedChange={(v) => setIsPrivate(v === true)} />
              Private (staff only)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={parentNotified} onCheckedChange={(v) => setParentNotified(v === true)} />
              Parent notified
            </label>
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Record" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
