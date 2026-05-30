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
import { createAppreciationAction, updateAppreciationAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export type AppreciationFormValues = {
  id?: string;
  studentId?: string;
  givenById?: string | null;
  title?: string;
  message?: string;
  category?: string;
  date?: Date | string;
  isPublished?: boolean;
};

function toDateInput(d?: Date | string) {
  if (!d) return new Date().toISOString().slice(0, 10);
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function AppreciationForm({
  appreciation, students, trigger,
}: {
  appreciation?: AppreciationFormValues;
  students: StudentOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = appreciation?.id ? "edit" : "create";

  const [studentId, setStudentId] = useState(appreciation?.studentId ?? "");
  const [category, setCategory] = useState(appreciation?.category ?? "BEHAVIOR");
  const [isPublished, setIsPublished] = useState(appreciation?.isPublished ?? true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("studentId", studentId);
    fd.set("category", category);
    fd.set("isPublished", isPublished ? "true" : "false");
    startTransition(async () => {
      const r =
        mode === "create"
          ? await createAppreciationAction(fd)
          : await updateAppreciationAction(appreciation!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Appreciation recorded" : "Updated");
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
          <SheetTitle>{mode === "create" ? "Appreciate a student" : "Edit appreciation"}</SheetTitle>
          <SheetDescription>Public notes appear on the student / parent dashboard.</SheetDescription>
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "BEHAVIOR")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BEHAVIOR">Behavior</SelectItem>
                  <SelectItem value="HELPFULNESS">Helpfulness</SelectItem>
                  <SelectItem value="IMPROVEMENT">Improvement</SelectItem>
                  <SelectItem value="CREATIVITY">Creativity</SelectItem>
                  <SelectItem value="LEADERSHIP">Leadership</SelectItem>
                  <SelectItem value="PUNCTUALITY">Punctuality</SelectItem>
                  <SelectItem value="ACADEMIC">Academic</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input name="date" type="date" defaultValue={toDateInput(appreciation?.date)} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={appreciation?.title ?? ""} required placeholder="Helped classmates with homework" />
          </div>

          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea name="message" rows={5} defaultValue={appreciation?.message ?? ""} required />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isPublished} onCheckedChange={(v) => setIsPublished(v === true)} />
            Publish (visible to parent + student)
          </label>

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
