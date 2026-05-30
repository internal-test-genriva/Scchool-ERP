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
import { PhotoUpload } from "@/components/photo-upload";
import { createPhotoAction, updatePhotoAction } from "./actions";

const NONE = "__none__";
type Opt = { id: string; name: string };

export type PhotoFormValues = {
  id?: string; title?: string;
  classId?: string | null; sectionId?: string | null; academicYearId?: string | null;
  weekStart?: string | null; photoUrl?: string; notes?: string | null;
};

export function PhotoForm({
  row, classes, sections, years, trigger,
}: {
  row?: PhotoFormValues;
  classes: Opt[]; sections: { id: string; name: string; classId: string }[]; years: Opt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = row?.id ? "edit" : "create";
  const [classId, setClassId] = useState(row?.classId ?? NONE);
  const [sectionId, setSectionId] = useState(row?.sectionId ?? NONE);
  const [yearId, setYearId] = useState(row?.academicYearId ?? NONE);
  const filteredSections = classId === NONE ? sections : sections.filter((s) => s.classId === classId);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get("photoUrl")) { toast.error("Upload a photo first"); return; }
    if (classId !== NONE) fd.set("classId", classId); else fd.delete("classId");
    if (sectionId !== NONE) fd.set("sectionId", sectionId); else fd.delete("sectionId");
    if (yearId !== NONE) fd.set("academicYearId", yearId); else fd.delete("academicYearId");
    startTransition(async () => {
      const r = mode === "create"
        ? await createPhotoAction(fd)
        : await updatePhotoAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Uploaded" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "Upload timetable photo" : "Edit photo"}</SheetTitle>
          <SheetDescription>For when the timetable is on paper — snap a photo, tag it.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <PhotoUpload name="photoUrl" initialUrl={row?.photoUrl} fallbackText="TT" label="Timetable photo" />

          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={row?.title ?? ""} required placeholder="Class 8-A · Week of Mar 4" />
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
              <Label>Year</Label>
              <Select value={yearId} onValueChange={(v) => setYearId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Week starting</Label>
            <Input name="weekStart" type="date" defaultValue={row?.weekStart ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea name="notes" rows={2} defaultValue={row?.notes ?? ""} />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Upload" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
