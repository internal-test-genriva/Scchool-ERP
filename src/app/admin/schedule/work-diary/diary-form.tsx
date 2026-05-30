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
import { createDiaryAction, updateDiaryAction } from "./actions";

const NONE = "__none__";
type Opt = { id: string; name: string };

export type DiaryFormValues = {
  id?: string; teacherId?: string; date?: string;
  classId?: string | null; sectionId?: string | null; subjectId?: string | null;
  periodNumber?: number | null;
  topicCovered?: string; homeworkGiven?: string | null; observations?: string | null;
  status?: string; reviewNote?: string | null;
};

export function DiaryForm({
  row, teachers, classes, sections, subjects, trigger,
}: {
  row?: DiaryFormValues;
  teachers: { id: string; name: string }[];
  classes: Opt[]; sections: { id: string; name: string; classId: string }[]; subjects: Opt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [teacherId, setTeacherId] = useState(row?.teacherId ?? "");
  const [classId, setClassId] = useState(row?.classId ?? NONE);
  const [sectionId, setSectionId] = useState(row?.sectionId ?? NONE);
  const [subjectId, setSubjectId] = useState(row?.subjectId ?? NONE);
  const [status, setStatus] = useState(row?.status ?? "SUBMITTED");
  const mode = row?.id ? "edit" : "create";
  const filteredSections = classId === NONE ? sections : sections.filter((s) => s.classId === classId);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!teacherId) { toast.error("Pick a teacher"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("teacherId", teacherId);
    if (classId !== NONE) fd.set("classId", classId); else fd.delete("classId");
    if (sectionId !== NONE) fd.set("sectionId", sectionId); else fd.delete("sectionId");
    if (subjectId !== NONE) fd.set("subjectId", subjectId); else fd.delete("subjectId");
    fd.set("status", status);
    startTransition(async () => {
      const r = mode === "create"
        ? await createDiaryAction(fd)
        : await updateDiaryAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New diary entry" : "Edit diary entry"}</SheetTitle>
          <SheetDescription>Daily teacher record — topic, homework, observations.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Teacher</Label>
              <Select value={teacherId} onValueChange={(v) => setTeacherId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Pick" /></SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input name="date" type="date" defaultValue={row?.date ?? ""} required />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1.5 col-span-1">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => { setClassId(v ?? NONE); setSectionId(NONE); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-1">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {filteredSections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-1">
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-1">
              <Label>Period #</Label>
              <Input name="periodNumber" type="number" min={0} max={20} defaultValue={row?.periodNumber ?? ""} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Topic covered</Label>
            <Textarea name="topicCovered" rows={2} defaultValue={row?.topicCovered ?? ""} required placeholder="Algebraic identities — (a+b)² and (a-b)²" />
          </div>

          <div className="space-y-1.5">
            <Label>Homework given</Label>
            <Textarea name="homeworkGiven" rows={2} defaultValue={row?.homeworkGiven ?? ""} placeholder="Exercise 4.1 Q1-10, due tomorrow" />
          </div>

          <div className="space-y-1.5">
            <Label>Observations</Label>
            <Textarea name="observations" rows={2} defaultValue={row?.observations ?? ""} placeholder="Class engagement high; revisit Q7 examples" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "SUBMITTED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="REVIEWED">Reviewed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Review note</Label>
              <Input name="reviewNote" defaultValue={row?.reviewNote ?? ""} placeholder="Optional reviewer comment" />
            </div>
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
