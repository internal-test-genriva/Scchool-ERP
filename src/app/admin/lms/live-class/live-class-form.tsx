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
import { createLiveClassAction, updateLiveClassAction } from "./actions";

type SectionOpt = { id: string; label: string };
type SubjectOpt = { id: string; name: string };
type StaffOpt = { id: string; firstName: string; lastName: string };

export type LiveClassFormValues = {
  id?: string;
  title?: string;
  description?: string | null;
  sectionId?: string;
  subjectId?: string | null;
  hostId?: string | null;
  scheduledAt?: Date | string;
  durationMinutes?: number;
  platform?: string;
  meetingUrl?: string;
  meetingId?: string | null;
  passcode?: string | null;
  recurrence?: string;
  recordingUrl?: string | null;
  status?: string;
  notes?: string | null;
};

const NONE = "__none__";

function toDateTimeInput(d?: Date | string) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  // YYYY-MM-DDTHH:MM in local time
  const off = date.getTimezoneOffset();
  const local = new Date(date.getTime() - off * 60_000);
  return local.toISOString().slice(0, 16);
}

export function LiveClassForm({
  liveClass, sections, subjects, staff, trigger,
}: {
  liveClass?: LiveClassFormValues;
  sections: SectionOpt[];
  subjects: SubjectOpt[];
  staff: StaffOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = liveClass?.id ? "edit" : "create";

  const [sectionId, setSectionId] = useState(liveClass?.sectionId ?? "");
  const [subjectId, setSubjectId] = useState(liveClass?.subjectId ?? NONE);
  const [hostId, setHostId] = useState(liveClass?.hostId ?? NONE);
  const [platform, setPlatform] = useState(liveClass?.platform ?? "GOOGLE_MEET");
  const [recurrence, setRecurrence] = useState(liveClass?.recurrence ?? "NONE");
  const [status, setStatus] = useState(liveClass?.status ?? "SCHEDULED");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sectionId) { toast.error("Pick a section"); return; }
    const fd = new FormData(e.currentTarget);
    fd.set("sectionId", sectionId);
    if (subjectId !== NONE) fd.set("subjectId", subjectId);
    if (hostId !== NONE) fd.set("hostId", hostId);
    fd.set("platform", platform);
    fd.set("recurrence", recurrence);
    fd.set("status", status);
    startTransition(async () => {
      const r =
        mode === "create"
          ? await createLiveClassAction(fd)
          : await updateLiveClassAction(liveClass!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Live class scheduled" : "Updated");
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
          <SheetTitle>{mode === "create" ? "Schedule live class" : "Edit live class"}</SheetTitle>
          <SheetDescription>Students of the chosen section will see the meeting link.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={liveClass?.title ?? ""} required placeholder="Algebra — variables & expressions" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Pick section" /></SelectTrigger>
                <SelectContent>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label>Scheduled at</Label>
              <Input
                name="scheduledAt"
                type="datetime-local"
                defaultValue={toDateTimeInput(liveClass?.scheduledAt)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Duration (min)</Label>
              <Input name="durationMinutes" type="number" min={5} max={600} defaultValue={liveClass?.durationMinutes ?? 45} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Host</Label>
              <Select value={hostId} onValueChange={(v) => setHostId(v ?? NONE)}>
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
              <Label>Platform</Label>
              <Select value={platform} onValueChange={(v) => setPlatform(v ?? "GOOGLE_MEET")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ZOOM">Zoom</SelectItem>
                  <SelectItem value="GOOGLE_MEET">Google Meet</SelectItem>
                  <SelectItem value="JITSI">Jitsi</SelectItem>
                  <SelectItem value="MS_TEAMS">MS Teams</SelectItem>
                  <SelectItem value="CUSTOM">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Meeting URL</Label>
            <Input name="meetingUrl" type="url" defaultValue={liveClass?.meetingUrl ?? ""} required placeholder="https://meet.google.com/..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Meeting ID</Label>
              <Input name="meetingId" defaultValue={liveClass?.meetingId ?? ""} placeholder="Optional" />
            </div>
            <div className="space-y-1.5">
              <Label>Passcode</Label>
              <Input name="passcode" defaultValue={liveClass?.passcode ?? ""} placeholder="Optional" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Recurrence</Label>
              <Select value={recurrence} onValueChange={(v) => setRecurrence(v ?? "NONE")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">One-off</SelectItem>
                  <SelectItem value="DAILY">Daily</SelectItem>
                  <SelectItem value="WEEKLY">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "SCHEDULED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  <SelectItem value="LIVE">Live</SelectItem>
                  <SelectItem value="ENDED">Ended</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Recording URL (after class)</Label>
            <Input name="recordingUrl" type="url" defaultValue={liveClass?.recordingUrl ?? ""} placeholder="Optional — paste after the session" />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={liveClass?.description ?? ""} />
          </div>

          <div className="space-y-1.5">
            <Label>Internal notes</Label>
            <Textarea name="notes" rows={2} defaultValue={liveClass?.notes ?? ""} />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Schedule" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
