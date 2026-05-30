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
import { createTestAction, updateTestAction } from "./actions";

type Opt = { id: string; name: string };
type SectionOpt = { id: string; label: string };

export type TestFormValues = {
  id?: string;
  title?: string;
  description?: string | null;
  instructions?: string | null;
  classId?: string | null;
  sectionId?: string | null;
  subjectId?: string | null;
  kind?: string;
  durationMin?: number;
  passMarks?: number;
  scheduledAt?: Date | string | null;
  endsAt?: Date | string | null;
  status?: string;
  randomizeOrder?: boolean;
  showResults?: boolean;
  attemptLimit?: number;
};

const NONE = "__none__";

function toLocal(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const off = date.getTimezoneOffset();
  return new Date(date.getTime() - off * 60_000).toISOString().slice(0, 16);
}

export function TestForm({
  test, classes, sections, subjects, trigger,
}: {
  test?: TestFormValues;
  classes: Opt[];
  sections: SectionOpt[];
  subjects: Opt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = test?.id ? "edit" : "create";

  const [classId, setClassId] = useState(test?.classId ?? NONE);
  const [sectionId, setSectionId] = useState(test?.sectionId ?? NONE);
  const [subjectId, setSubjectId] = useState(test?.subjectId ?? NONE);
  const [kind, setKind] = useState(test?.kind ?? "CLASS_TEST");
  const [status, setStatus] = useState(test?.status ?? "DRAFT");
  const [randomize, setRandomize] = useState(test?.randomizeOrder ?? false);
  const [showResults, setShowResults] = useState(test?.showResults ?? true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (classId !== NONE) fd.set("classId", classId);
    if (sectionId !== NONE) fd.set("sectionId", sectionId);
    if (subjectId !== NONE) fd.set("subjectId", subjectId);
    fd.set("kind", kind);
    fd.set("status", status);
    fd.set("randomizeOrder", randomize ? "true" : "false");
    fd.set("showResults", showResults ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createTestAction(fd)
          : await updateTestAction(test!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Test created" : "Updated");
        setOpen(false);
        if (mode === "create" && r.id) {
          router.push(`/admin/exam/test/${r.id}`);
        } else {
          router.refresh();
        }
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
          <SheetTitle>{mode === "create" ? "New test" : "Edit test"}</SheetTitle>
          <SheetDescription>Create the test, then pick questions from the bank on the detail page.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={test?.title ?? ""} required placeholder="Unit 3 — Algebra test" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => setClassId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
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
              <Label>Kind</Label>
              <Select value={kind} onValueChange={(v) => setKind(v ?? "CLASS_TEST")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRACTICE">Practice</SelectItem>
                  <SelectItem value="CLASS_TEST">Class test</SelectItem>
                  <SelectItem value="UNIT_TEST">Unit test</SelectItem>
                  <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
                  <SelectItem value="TERM_EXAM">Term exam</SelectItem>
                  <SelectItem value="FINAL_EXAM">Final exam</SelectItem>
                  <SelectItem value="OLYMPIAD">Olympiad</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "DRAFT")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="IN_PROGRESS">In progress</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Duration (min)</Label>
              <Input name="durationMin" type="number" min={5} max={720} defaultValue={test?.durationMin ?? 60} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Scheduled at</Label>
              <Input name="scheduledAt" type="datetime-local" defaultValue={toLocal(test?.scheduledAt)} />
            </div>
            <div className="space-y-1.5">
              <Label>Ends at</Label>
              <Input name="endsAt" type="datetime-local" defaultValue={toLocal(test?.endsAt)} />
            </div>
            <div className="space-y-1.5">
              <Label>Pass marks</Label>
              <Input name="passMarks" type="number" min={0} max={1000} defaultValue={test?.passMarks ?? 0} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={2} defaultValue={test?.description ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Instructions</Label>
            <Textarea name="instructions" rows={3} defaultValue={test?.instructions ?? ""} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Attempt limit</Label>
              <Input name="attemptLimit" type="number" min={1} max={20} defaultValue={test?.attemptLimit ?? 1} />
            </div>
            <div className="flex flex-col gap-2 pt-6 text-sm">
              <label className="flex items-center gap-2">
                <Checkbox checked={randomize} onCheckedChange={(v) => setRandomize(v === true)} />
                Randomize question order
              </label>
              <label className="flex items-center gap-2">
                <Checkbox checked={showResults} onCheckedChange={(v) => setShowResults(v === true)} />
                Show results to students
              </label>
            </div>
          </div>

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
