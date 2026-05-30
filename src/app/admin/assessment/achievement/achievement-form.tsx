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
import { createAchievementAction, updateAchievementAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export type AchievementFormValues = {
  id?: string;
  studentId?: string;
  title?: string;
  description?: string | null;
  category?: string;
  level?: string;
  position?: string | null;
  date?: Date | string;
  awardedBy?: string | null;
  certificateUrl?: string | null;
  points?: number;
};

const NONE = "__none__";

function toDateInput(d?: Date | string) {
  if (!d) return new Date().toISOString().slice(0, 10);
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function AchievementForm({
  achievement, students, trigger,
}: {
  achievement?: AchievementFormValues;
  students: StudentOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = achievement?.id ? "edit" : "create";

  const [studentId, setStudentId] = useState(achievement?.studentId ?? "");
  const [category, setCategory] = useState(achievement?.category ?? "ACADEMIC");
  const [level, setLevel] = useState(achievement?.level ?? "SCHOOL");
  const [position, setPosition] = useState(achievement?.position ?? NONE);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("studentId", studentId);
    fd.set("category", category);
    fd.set("level", level);
    if (position !== NONE) fd.set("position", position);
    startTransition(async () => {
      const r =
        mode === "create"
          ? await createAchievementAction(fd)
          : await updateAchievementAction(achievement!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Achievement recorded" : "Updated");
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
          <SheetTitle>{mode === "create" ? "Record achievement" : "Edit achievement"}</SheetTitle>
          <SheetDescription>Awards, medals, podium finishes — earned by a student.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent>
                {students.slice(0, 1500).map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName} · {s.admissionNo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={achievement?.title ?? ""} required placeholder="State-level Maths Olympiad — Gold" />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={achievement?.description ?? ""} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "ACADEMIC")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACADEMIC">Academic</SelectItem>
                  <SelectItem value="SPORTS">Sports</SelectItem>
                  <SelectItem value="ARTS">Arts</SelectItem>
                  <SelectItem value="CULTURAL">Cultural</SelectItem>
                  <SelectItem value="LEADERSHIP">Leadership</SelectItem>
                  <SelectItem value="SCIENCE">Science</SelectItem>
                  <SelectItem value="OLYMPIAD">Olympiad</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Level</Label>
              <Select value={level} onValueChange={(v) => setLevel(v ?? "SCHOOL")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHOOL">School</SelectItem>
                  <SelectItem value="INTER_SCHOOL">Inter-school</SelectItem>
                  <SelectItem value="DISTRICT">District</SelectItem>
                  <SelectItem value="STATE">State</SelectItem>
                  <SelectItem value="NATIONAL">National</SelectItem>
                  <SelectItem value="INTERNATIONAL">International</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Position</Label>
              <Select value={position ?? NONE} onValueChange={(v) => setPosition(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  <SelectItem value="WINNER">Winner</SelectItem>
                  <SelectItem value="RUNNER_UP">Runner-up</SelectItem>
                  <SelectItem value="SECOND_RUNNER_UP">2nd runner-up</SelectItem>
                  <SelectItem value="GOLD">Gold</SelectItem>
                  <SelectItem value="SILVER">Silver</SelectItem>
                  <SelectItem value="BRONZE">Bronze</SelectItem>
                  <SelectItem value="HONORABLE_MENTION">Honorable mention</SelectItem>
                  <SelectItem value="PARTICIPANT">Participant</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input name="date" type="date" defaultValue={toDateInput(achievement?.date)} required />
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>Awarded by</Label>
              <Input name="awardedBy" defaultValue={achievement?.awardedBy ?? ""} placeholder="CBSE / state board / org name" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Certificate URL</Label>
              <Input name="certificateUrl" type="url" defaultValue={achievement?.certificateUrl ?? ""} placeholder="https://..." />
            </div>
            <div className="space-y-1.5">
              <Label>Points</Label>
              <Input name="points" type="number" min={0} max={10000} defaultValue={achievement?.points ?? 0} />
            </div>
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Record" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
