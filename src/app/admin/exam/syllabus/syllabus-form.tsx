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
import { createSyllabusAction, updateSyllabusAction } from "./actions";

type Opt = { id: string; name: string };
type YearOpt = { id: string; name: string };

export type SyllabusFormValues = {
  id?: string;
  title?: string;
  description?: string | null;
  classId?: string;
  subjectId?: string;
  academicYearId?: string | null;
  attachmentUrl?: string | null;
  status?: string;
};

const NONE = "__none__";

export function SyllabusForm({
  syllabus, classes, subjects, years, trigger,
}: {
  syllabus?: SyllabusFormValues;
  classes: Opt[];
  subjects: Opt[];
  years: YearOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = syllabus?.id ? "edit" : "create";

  const [classId, setClassId] = useState(syllabus?.classId ?? "");
  const [subjectId, setSubjectId] = useState(syllabus?.subjectId ?? "");
  const [yearId, setYearId] = useState(syllabus?.academicYearId ?? NONE);
  const [status, setStatus] = useState(syllabus?.status ?? "PUBLISHED");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!classId || !subjectId) { toast.error("Pick class + subject"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("classId", classId);
    fd.set("subjectId", subjectId);
    if (yearId !== NONE) fd.set("academicYearId", yearId);
    fd.set("status", status);
    startTransition(async () => {
      const r =
        mode === "create"
          ? await createSyllabusAction(fd)
          : await updateSyllabusAction(syllabus!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Syllabus created" : "Updated");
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
          <SheetTitle>{mode === "create" ? "New syllabus" : "Edit syllabus"}</SheetTitle>
          <SheetDescription>Add chapters from the syllabus detail page after creating.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={syllabus?.title ?? ""} required placeholder="Class 5 — Mathematics syllabus" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Pick" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Pick" /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Year</Label>
              <Select value={yearId} onValueChange={(v) => setYearId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {years.map((y) => (
                    <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "PUBLISHED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={syllabus?.description ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Attachment URL (full PDF)</Label>
            <Input name="attachmentUrl" type="url" defaultValue={syllabus?.attachmentUrl ?? ""} placeholder="https://..." />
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
