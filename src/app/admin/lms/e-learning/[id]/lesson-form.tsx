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
import { addLessonAction } from "../actions";

export function LessonForm({
  courseId, trigger,
}: { courseId: string; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState("VIDEO");
  const [isPreview, setIsPreview] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("courseId", courseId);
    fd.set("kind", kind);
    fd.set("isPreview", isPreview ? "true" : "false");
    startTransition(async () => {
      const r = await addLessonAction(fd);
      if (r.ok) {
        toast.success("Lesson added");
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
          <SheetTitle>Add lesson</SheetTitle>
          <SheetDescription>Lessons appear in sort-order. Duration in seconds rolls up to course total.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" required placeholder="What are variables?" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kind</Label>
              <Select value={kind} onValueChange={(v) => setKind(v ?? "VIDEO")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VIDEO">Video</SelectItem>
                  <SelectItem value="ARTICLE">Article</SelectItem>
                  <SelectItem value="PDF">PDF</SelectItem>
                  <SelectItem value="QUIZ">Quiz</SelectItem>
                  <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Sort order</Label>
              <Input name="sortOrder" type="number" min={0} defaultValue={100} />
            </div>
          </div>

          {kind === "VIDEO" ? (
            <>
              <div className="space-y-1.5">
                <Label>Video URL</Label>
                <Input name="videoUrl" type="url" placeholder="https://youtube.com/..." />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (seconds)</Label>
                <Input name="durationSec" type="number" min={0} defaultValue={0} />
              </div>
            </>
          ) : kind === "ARTICLE" ? (
            <div className="space-y-1.5">
              <Label>Content (markdown)</Label>
              <Textarea name="contentMd" rows={6} placeholder="Write the lesson..." />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Attachment URL</Label>
              <Input name="attachmentUrl" type="url" placeholder="https://..." />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isPreview} onCheckedChange={(v) => setIsPreview(v === true)} />
            Mark as free preview
          </label>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add lesson"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
