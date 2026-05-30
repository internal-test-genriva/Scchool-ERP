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
import { createCourseAction, updateCourseAction } from "./actions";

type Opt = { id: string; name: string };
type StaffOpt = { id: string; firstName: string; lastName: string };

export type CourseFormValues = {
  id?: string;
  title?: string;
  description?: string | null;
  subjectId?: string | null;
  classId?: string | null;
  instructorId?: string | null;
  thumbnailUrl?: string | null;
  level?: string | null;
  status?: string;
};

const NONE = "__none__";

export function CourseForm({
  course, subjects, classes, staff, trigger,
}: {
  course?: CourseFormValues;
  subjects: Opt[];
  classes: Opt[];
  staff: StaffOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = course?.id ? "edit" : "create";

  const [status, setStatus] = useState(course?.status ?? "DRAFT");
  const [level, setLevel] = useState(course?.level ?? NONE);
  const [subjectId, setSubjectId] = useState(course?.subjectId ?? NONE);
  const [classId, setClassId] = useState(course?.classId ?? NONE);
  const [instructorId, setInstructorId] = useState(course?.instructorId ?? NONE);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("status", status);
    if (level !== NONE) fd.set("level", level);
    if (subjectId !== NONE) fd.set("subjectId", subjectId);
    if (classId !== NONE) fd.set("classId", classId);
    if (instructorId !== NONE) fd.set("instructorId", instructorId);

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createCourseAction(fd)
          : await updateCourseAction(course!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Course created" : "Updated");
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
          <SheetTitle>{mode === "create" ? "New course" : "Edit course"}</SheetTitle>
          <SheetDescription>Create the course first; add lessons from the course page.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={course?.title ?? ""} required placeholder="Introduction to Algebra" />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={course?.description ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Thumbnail URL</Label>
            <Input name="thumbnailUrl" type="url" defaultValue={course?.thumbnailUrl ?? ""} placeholder="https://..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Instructor</Label>
              <Select value={instructorId} onValueChange={(v) => setInstructorId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {staff.slice(0, 500).map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Level</Label>
              <Select value={level} onValueChange={(v) => setLevel(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  <SelectItem value="BEGINNER">Beginner</SelectItem>
                  <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                  <SelectItem value="ADVANCED">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "DRAFT")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                </SelectContent>
              </Select>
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
