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
import { createMaterialAction, updateMaterialAction } from "./actions";

type Opt = { id: string; name: string };

export type MaterialFormValues = {
  id?: string;
  title?: string;
  description?: string | null;
  kind?: string;
  subjectId?: string | null;
  classId?: string | null;
  url?: string;
  thumbnailUrl?: string | null;
  status?: string;
  tags?: string | null;
};

const NONE = "__none__";

export function MaterialForm({
  material, subjects, classes, trigger,
}: {
  material?: MaterialFormValues;
  subjects: Opt[];
  classes: Opt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = material?.id ? "edit" : "create";

  const [kind, setKind] = useState(material?.kind ?? "NOTES");
  const [status, setStatus] = useState(material?.status ?? "PUBLISHED");
  const [subjectId, setSubjectId] = useState(material?.subjectId ?? NONE);
  const [classId, setClassId] = useState(material?.classId ?? NONE);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("kind", kind);
    fd.set("status", status);
    if (subjectId !== NONE) fd.set("subjectId", subjectId);
    if (classId !== NONE) fd.set("classId", classId);
    startTransition(async () => {
      const r =
        mode === "create"
          ? await createMaterialAction(fd)
          : await updateMaterialAction(material!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Material uploaded" : "Updated");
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
          <SheetTitle>{mode === "create" ? "Upload study material" : "Edit material"}</SheetTitle>
          <SheetDescription>Link a file (drive, S3, etc.) and tag it to a class/subject.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={material?.title ?? ""} required placeholder="Chapter 3 — Algebra notes" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kind</Label>
              <Select value={kind} onValueChange={(v) => setKind(v ?? "NOTES")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NOTES">Notes</SelectItem>
                  <SelectItem value="SLIDES">Slides</SelectItem>
                  <SelectItem value="BOOK">Book</SelectItem>
                  <SelectItem value="REFERENCE">Reference</SelectItem>
                  <SelectItem value="WORKSHEET">Worksheet</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "PUBLISHED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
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

          <div className="space-y-1.5">
            <Label>File URL</Label>
            <Input
              name="url"
              type="url"
              defaultValue={material?.url ?? ""}
              required
              placeholder="https://drive.google.com/..."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={material?.description ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Tags</Label>
            <Input name="tags" defaultValue={material?.tags ?? ""} placeholder="comma, separated" />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Upload" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
