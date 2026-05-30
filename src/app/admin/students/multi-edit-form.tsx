"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bulkEditStudentsAction } from "./bulk-actions";
import type { SectionBrief } from "@/server/class-section/service";

const KEEP = "__keep__";

export function MultiEditForm({
  studentIds,
  sections,
  trigger,
  onDone,
}: {
  studentIds: string[];
  sections: SectionBrief[];
  trigger: React.ReactNode;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [status, setStatus] = useState(KEEP);
  const [sectionId, setSectionId] = useState(KEEP);
  const [bloodGroup, setBloodGroup] = useState("");
  const [category, setCategory] = useState(KEEP);
  const [religion, setReligion] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("studentIds", JSON.stringify(studentIds));
    if (status !== KEEP) fd.set("status", status);
    if (sectionId !== KEEP) fd.set("sectionId", sectionId);
    if (bloodGroup) fd.set("bloodGroup", bloodGroup);
    if (category !== KEEP) fd.set("category", category);
    if (religion) fd.set("religion", religion);

    startTransition(async () => {
      const r = await bulkEditStudentsAction(fd);
      if (r.ok) {
        toast.success(`Updated ${r.updated} student${r.updated === 1 ? "" : "s"}`);
        setOpen(false);
        onDone?.();
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Multi-edit students</SheetTitle>
          <SheetDescription>
            Applying changes to <strong>{studentIds.length}</strong> selected student
            {studentIds.length === 1 ? "" : "s"}. Leave a field blank/“Keep current” to skip.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v ?? "")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={KEEP}>Keep current</SelectItem>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                <SelectItem value="ALUMNI">ALUMNI</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Move to section (active year)</Label>
            <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? "")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={KEEP}>Keep current</SelectItem>
                {sections.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Blood group</Label>
              <Input value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} placeholder="—" />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={KEEP}>Keep</SelectItem>
                  <SelectItem value="GEN">GEN</SelectItem>
                  <SelectItem value="OBC">OBC</SelectItem>
                  <SelectItem value="SC">SC</SelectItem>
                  <SelectItem value="ST">ST</SelectItem>
                  <SelectItem value="EWS">EWS</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Religion</Label>
            <Input value={religion} onChange={(e) => setReligion(e.target.value)} placeholder="—" />
          </div>

          <SheetFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Applying…" : "Apply changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
