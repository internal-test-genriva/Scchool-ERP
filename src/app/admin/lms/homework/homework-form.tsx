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
import { createHomeworkAction, updateHomeworkAction } from "./actions";

type SectionOpt = { id: string; label: string };
type SubjectOpt = { id: string; name: string };

export type HomeworkFormValues = {
  id?: string;
  title?: string;
  description?: string;
  instructions?: string | null;
  sectionId?: string;
  subjectId?: string | null;
  dueDate?: Date | string;
  maxScore?: number;
  attachmentUrl?: string | null;
  allowLateSubmission?: boolean;
  status?: string;
};

const NONE = "__none__";

function toDateInput(d?: Date | string) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function HomeworkForm({
  homework, sections, subjects, trigger,
}: {
  homework?: HomeworkFormValues;
  sections: SectionOpt[];
  subjects: SubjectOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = homework?.id ? "edit" : "create";

  const [sectionId, setSectionId] = useState(homework?.sectionId ?? "");
  const [subjectId, setSubjectId] = useState(homework?.subjectId ?? NONE);
  const [status, setStatus] = useState(homework?.status ?? "PUBLISHED");
  const [allowLate, setAllowLate] = useState(homework?.allowLateSubmission ?? false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sectionId) { toast.error("Pick a section"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("sectionId", sectionId);
    if (subjectId !== NONE) fd.set("subjectId", subjectId);
    fd.set("status", status);
    fd.set("allowLateSubmission", allowLate ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createHomeworkAction(fd)
          : await updateHomeworkAction(homework!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Homework created" : "Updated");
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
          <SheetTitle>{mode === "create" ? "New homework" : "Edit homework"}</SheetTitle>
          <SheetDescription>Students of the chosen section see this from their portal.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={homework?.title ?? ""} required placeholder="Algebra worksheet — Ch 3" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Pick section" /></SelectTrigger>
                <SelectContent>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Due date</Label>
              <Input name="dueDate" type="date" defaultValue={toDateInput(homework?.dueDate)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Max score</Label>
              <Input name="maxScore" type="number" min={1} max={1000} defaultValue={homework?.maxScore ?? 100} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "PUBLISHED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={4} defaultValue={homework?.description ?? ""} required />
          </div>

          <div className="space-y-1.5">
            <Label>Instructions</Label>
            <Textarea name="instructions" rows={3} defaultValue={homework?.instructions ?? ""} placeholder="Optional — formatting, submission rules" />
          </div>

          <div className="space-y-1.5">
            <Label>Attachment URL</Label>
            <Input
              name="attachmentUrl"
              type="url"
              defaultValue={homework?.attachmentUrl ?? ""}
              placeholder="https://drive.google.com/..."
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={allowLate} onCheckedChange={(v) => setAllowLate(v === true)} />
            Allow late submission
          </label>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
