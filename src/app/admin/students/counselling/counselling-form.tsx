"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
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
import { createCounsellingAction, updateCounsellingAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };
type CounsellorOpt = { id: string; firstName: string; lastName: string; designation: string | null };

export type CounsellingFormValues = {
  id?: string;
  studentId?: string;
  counsellorId?: string | null;
  date?: Date | string;
  type?: string;
  severity?: string;
  topic?: string;
  observation?: string;
  recommendation?: string | null;
  followUpOn?: Date | string | null;
  isConfidential?: boolean;
};

const NONE = "__none__";

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function CounsellingForm({
  students,
  counsellors,
  session,
  trigger,
}: {
  students: StudentOpt[];
  counsellors: CounsellorOpt[];
  session?: CounsellingFormValues;
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = session?.id ? "edit" : "create";

  const [studentId, setStudentId] = useState(session?.studentId ?? "");
  const [counsellorId, setCounsellorId] = useState(session?.counsellorId ?? NONE);
  const [type, setType] = useState(session?.type ?? "ACADEMIC");
  const [severity, setSeverity] = useState(session?.severity ?? "LOW");
  const [isConfidential, setIsConfidential] = useState(session?.isConfidential ?? true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("studentId", studentId);
    if (counsellorId !== NONE) fd.set("counsellorId", counsellorId);
    fd.set("type", type);
    fd.set("severity", severity);
    fd.set("isConfidential", isConfidential ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createCounsellingAction(fd)
          : await updateCounsellingAction(session!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Session logged" : "Session updated");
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
        {trigger ?? <Button><PlusIcon className="size-4" />Log session</Button>}
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "Log counselling session" : "Edit session"}</SheetTitle>
          <SheetDescription>Type, severity and observation are saved per session for trend tracking.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Student</Label>
              <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {students.slice(0, 1500).map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName} · {s.admissionNo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Counsellor</Label>
              <Select value={counsellorId ?? NONE} onValueChange={(v) => setCounsellorId(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {counsellors.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input name="date" type="date" defaultValue={toDateInput(session?.date) || new Date().toISOString().slice(0, 10)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACADEMIC">Academic</SelectItem>
                  <SelectItem value="BEHAVIORAL">Behavioral</SelectItem>
                  <SelectItem value="EMOTIONAL">Emotional</SelectItem>
                  <SelectItem value="CAREER">Career</SelectItem>
                  <SelectItem value="PARENT_MEETING">Parent meeting</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select value={severity} onValueChange={(v) => setSeverity(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Topic</Label>
            <Input name="topic" defaultValue={session?.topic ?? ""} required placeholder="E.g. Math performance dip" />
          </div>

          <div className="space-y-1.5">
            <Label>Observation</Label>
            <Textarea name="observation" rows={4} defaultValue={session?.observation ?? ""} required />
          </div>

          <div className="space-y-1.5">
            <Label>Recommendation</Label>
            <Textarea name="recommendation" rows={3} defaultValue={session?.recommendation ?? ""} />
          </div>

          <div className="grid grid-cols-2 gap-3 items-end">
            <div className="space-y-1.5">
              <Label>Follow up on</Label>
              <Input name="followUpOn" type="date" defaultValue={toDateInput(session?.followUpOn)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isConfidential} onCheckedChange={(v) => setIsConfidential(v === true)} />
              Confidential (hide from teachers)
            </label>
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Log" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
