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
import { Checkbox } from "@/components/ui/checkbox";
import { createEventAction, updateEventAction } from "./actions";

export type EventFormValues = {
  id?: string; title?: string; category?: string; audience?: string;
  startDate?: string; endDate?: string | null;
  startTime?: string | null; endTime?: string | null;
  location?: string | null; description?: string | null;
  colorHex?: string | null; coverUrl?: string | null;
  organizer?: string | null; classId?: string | null; sectionId?: string | null;
  isPublic?: boolean; cancelled?: boolean;
};

const swatches = [
  { name: "Brand",   hex: "#E85002" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Sky",     hex: "#0ea5e9" },
  { name: "Violet",  hex: "#8b5cf6" },
  { name: "Rose",    hex: "#f43f5e" },
  { name: "Amber",   hex: "#f59e0b" },
  { name: "Slate",   hex: "#64748b" },
];

export function EventForm({ row, trigger }: { row?: EventFormValues; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = row?.id ? "edit" : "create";
  const [category, setCategory] = useState(row?.category ?? "OTHER");
  const [audience, setAudience] = useState(row?.audience ?? "ALL");
  const [color, setColor] = useState(row?.colorHex ?? "#E85002");
  const [isPublic, setIsPublic] = useState(row?.isPublic ?? true);
  const [cancelled, setCancelled] = useState(row?.cancelled ?? false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("category", category);
    fd.set("audience", audience);
    fd.set("colorHex", color);
    fd.set("isPublic", isPublic ? "true" : "false");
    fd.set("cancelled", cancelled ? "true" : "false");
    startTransition(async () => {
      const r = mode === "create"
        ? await createEventAction(fd)
        : await updateEventAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New event" : "Edit event"}</SheetTitle>
          <SheetDescription>Add a school event — sports day, parent meet, trip, etc.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={row?.title ?? ""} required placeholder="Annual Sports Day" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "OTHER")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACADEMIC">Academic</SelectItem>
                  <SelectItem value="CULTURAL">Cultural</SelectItem>
                  <SelectItem value="SPORTS">Sports</SelectItem>
                  <SelectItem value="PARENT_MEETING">Parent meeting</SelectItem>
                  <SelectItem value="ASSEMBLY">Assembly</SelectItem>
                  <SelectItem value="EXAM">Exam</SelectItem>
                  <SelectItem value="HOLIDAY">Holiday</SelectItem>
                  <SelectItem value="CELEBRATION">Celebration</SelectItem>
                  <SelectItem value="TRIP">Trip</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={(v) => setAudience(v ?? "ALL")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Everyone</SelectItem>
                  <SelectItem value="STUDENTS">Students</SelectItem>
                  <SelectItem value="STAFF">Staff</SelectItem>
                  <SelectItem value="PARENTS">Parents</SelectItem>
                  <SelectItem value="ADMIN_ONLY">Admin only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start date</Label>
              <Input name="startDate" type="date" defaultValue={row?.startDate ?? ""} required />
            </div>
            <div className="space-y-1.5">
              <Label>End date</Label>
              <Input name="endDate" type="date" defaultValue={row?.endDate ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Start time</Label>
              <Input name="startTime" type="time" defaultValue={row?.startTime ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>End time</Label>
              <Input name="endTime" type="time" defaultValue={row?.endTime ?? ""} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input name="location" defaultValue={row?.location ?? ""} placeholder="Auditorium" />
            </div>
            <div className="space-y-1.5">
              <Label>Organizer</Label>
              <Input name="organizer" defaultValue={row?.organizer ?? ""} placeholder="PT department" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Cover image URL</Label>
            <Input name="coverUrl" type="url" defaultValue={row?.coverUrl ?? ""} placeholder="https://…" />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={row?.description ?? ""} />
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Calendar color</Label>
            <div className="flex flex-wrap gap-1.5">
              {swatches.map((s) => (
                <button
                  key={s.hex}
                  type="button"
                  onClick={() => setColor(s.hex)}
                  className={`size-7 rounded-full ring-2 ring-offset-2 ${color === s.hex ? "ring-black" : "ring-transparent"}`}
                  style={{ background: s.hex }}
                  title={s.name}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-2xl border border-black/5 bg-white p-3">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isPublic} onCheckedChange={(v) => setIsPublic(v === true)} />
              Publish to portals
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={cancelled} onCheckedChange={(v) => setCancelled(v === true)} />
              Cancelled
            </label>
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
