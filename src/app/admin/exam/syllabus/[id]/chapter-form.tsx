"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { addChapterAction, updateChapterAction } from "../actions";

export type ChapterFormValues = {
  id?: string;
  syllabusId: string;
  title?: string;
  description?: string | null;
  sortOrder?: number;
  estHours?: number;
  topics?: string | null;
  isCompleted?: boolean;
};

export function ChapterForm({
  syllabusId, chapter, trigger,
}: {
  syllabusId: string;
  chapter?: ChapterFormValues;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [isCompleted, setIsCompleted] = useState(chapter?.isCompleted ?? false);
  const mode = chapter?.id ? "edit" : "create";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("syllabusId", syllabusId);
    fd.set("isCompleted", isCompleted ? "true" : "false");
    startTransition(async () => {
      const r =
        mode === "create"
          ? await addChapterAction(fd)
          : await updateChapterAction(chapter!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Chapter added" : "Updated");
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
          <SheetTitle>{mode === "create" ? "Add chapter" : "Edit chapter"}</SheetTitle>
          <SheetDescription>Topics can be a newline-separated list — they render as bullets.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={chapter?.title ?? ""} required placeholder="Chapter 3 — Algebra" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Sort order</Label>
              <Input name="sortOrder" type="number" min={0} defaultValue={chapter?.sortOrder ?? 100} />
            </div>
            <div className="space-y-1.5">
              <Label>Est. hours</Label>
              <Input name="estHours" type="number" min={0} max={500} defaultValue={chapter?.estHours ?? 0} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={chapter?.description ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Topics (one per line)</Label>
            <Textarea
              name="topics"
              rows={5}
              defaultValue={chapter?.topics ?? ""}
              placeholder={"Variables and expressions\nLinear equations\nWord problems"}
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isCompleted} onCheckedChange={(v) => setIsCompleted(v === true)} />
            Mark as completed
          </label>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Add chapter" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
