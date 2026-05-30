"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createActivityAction, updateActivityAction } from "./actions";

const NONE = "__none__";
type Opt = { id: string; name: string };

export type ActivityFormValues = {
  id?: string; name?: string; typeOfExamId?: string;
  classId?: string | null; sectionId?: string | null; subjectId?: string | null; patternId?: string | null;
  academicYearId?: string | null;
  examDate?: string; startTime?: string | null; endTime?: string | null;
  durationMin?: number; totalMarks?: number; passMarks?: number;
  room?: string | null; instructions?: string | null;
  status?: string;
};

export function ActivityForm({
  row, types, patterns, classes, sections, subjects, years, trigger,
}: {
  row?: ActivityFormValues;
  types: Opt[]; patterns: Opt[]; classes: Opt[];
  sections: { id: string; name: string; classId: string }[];
  subjects: Opt[]; years: Opt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = row?.id ? "edit" : "create";

  const [typeId, setTypeId] = useState(row?.typeOfExamId ?? "");
  const [patternId, setPatternId] = useState(row?.patternId ?? NONE);
  const [classId, setClassId] = useState(row?.classId ?? NONE);
  const [sectionId, setSectionId] = useState(row?.sectionId ?? NONE);
  const [subjectId, setSubjectId] = useState(row?.subjectId ?? NONE);
  const [yearId, setYearId] = useState(row?.academicYearId ?? NONE);
  const [status, setStatus] = useState(row?.status ?? "SCHEDULED");

  const filteredSections = classId === NONE ? sections : sections.filter((s) => s.classId === classId);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!typeId) { toast.error("Pick exam type"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("typeOfExamId", typeId);
    if (patternId !== NONE) fd.set("patternId", patternId); else fd.delete("patternId");
    if (classId !== NONE) fd.set("classId", classId); else fd.delete("classId");
    if (sectionId !== NONE) fd.set("sectionId", sectionId); else fd.delete("sectionId");
    if (subjectId !== NONE) fd.set("subjectId", subjectId); else fd.delete("subjectId");
    if (yearId !== NONE) fd.set("academicYearId", yearId); else fd.delete("academicYearId");
    fd.set("status", status);
    startTransition(async () => {
      const r = mode === "create"
        ? await createActivityAction(fd)
        : await updateActivityAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New exam activity" : "Edit activity"}</SheetTitle>
          <SheetDescription>An actual scheduled paper. Marks are entered against this.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Activity name</Label>
            <Input name="name" defaultValue={row?.name ?? ""} required placeholder="Mid-term Maths — Class 8" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type of exam</Label>
              <Select value={typeId} onValueChange={(v) => setTypeId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Pick" /></SelectTrigger>
                <SelectContent>
                  {types.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Pattern</Label>
              <Select value={patternId} onValueChange={(v) => setPatternId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {patterns.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => { setClassId(v ?? NONE); setSectionId(NONE); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>All</SelectItem>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>All</SelectItem>
                  {filteredSections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Academic year</Label>
              <Select value={yearId} onValueChange={(v) => setYearId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "SCHEDULED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  <SelectItem value="ONGOING">Ongoing</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="RESULT_PUBLISHED">Result published</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Exam date</Label>
              <Input name="examDate" type="date" defaultValue={row?.examDate ?? ""} required />
            </div>
            <div className="space-y-1.5">
              <Label>Start</Label>
              <Input name="startTime" type="time" defaultValue={row?.startTime ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>End</Label>
              <Input name="endTime" type="time" defaultValue={row?.endTime ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Duration (min)</Label>
              <Input name="durationMin" type="number" defaultValue={row?.durationMin ?? 60} />
            </div>
            <div className="space-y-1.5">
              <Label>Total marks</Label>
              <Input name="totalMarks" type="number" defaultValue={row?.totalMarks ?? 100} required />
            </div>
            <div className="space-y-1.5">
              <Label>Pass marks</Label>
              <Input name="passMarks" type="number" defaultValue={row?.passMarks ?? 33} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Room</Label>
            <Input name="room" defaultValue={row?.room ?? ""} placeholder="Room 204 / Auditorium" />
          </div>

          <div className="space-y-1.5">
            <Label>Instructions</Label>
            <Textarea name="instructions" rows={3} defaultValue={row?.instructions ?? ""} />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Create" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
