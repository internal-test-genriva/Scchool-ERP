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
import { createEntryAction, updateEntryAction } from "./actions";

const NONE = "__none__";

export type EntryFormValues = {
  id?: string; title?: string; type?: string;
  startDate?: string; endDate?: string | null;
  academicYearId?: string | null;
  description?: string | null;
  colorHex?: string | null;
  isPublished?: boolean;
};

const swatches = [
  { hex: "#E85002" }, { hex: "#10b981" }, { hex: "#0ea5e9" },
  { hex: "#8b5cf6" }, { hex: "#f43f5e" }, { hex: "#f59e0b" },
  { hex: "#64748b" },
];

export function EntryForm({
  row, years, trigger,
}: { row?: EntryFormValues; years: { id: string; name: string }[]; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState(row?.type ?? "GENERAL");
  const [yearId, setYearId] = useState(row?.academicYearId ?? NONE);
  const [color, setColor] = useState(row?.colorHex ?? "#E85002");
  const [pub, setPub] = useState(row?.isPublished ?? true);
  const mode = row?.id ? "edit" : "create";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("type", type);
    if (yearId !== NONE) fd.set("academicYearId", yearId); else fd.delete("academicYearId");
    fd.set("colorHex", color);
    fd.set("isPublished", pub ? "true" : "false");
    startTransition(async () => {
      const r = mode === "create"
        ? await createEntryAction(fd)
        : await updateEntryAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New academic entry" : "Edit entry"}</SheetTitle>
          <SheetDescription>Term start/end, vacations, exam week, orientation, etc.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input name="title" defaultValue={row?.title ?? ""} required placeholder="Summer vacation" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "GENERAL")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="TERM_START">Term start</SelectItem>
                  <SelectItem value="TERM_END">Term end</SelectItem>
                  <SelectItem value="VACATION">Vacation</SelectItem>
                  <SelectItem value="EXAM_WEEK">Exam week</SelectItem>
                  <SelectItem value="ADMISSION_WINDOW">Admission window</SelectItem>
                  <SelectItem value="RESULT_DAY">Result day</SelectItem>
                  <SelectItem value="ORIENTATION">Orientation</SelectItem>
                  <SelectItem value="GENERAL">General</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Academic year</Label>
              <Select value={yearId} onValueChange={(v) => setYearId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}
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
                />
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={pub} onCheckedChange={(v) => setPub(v === true)} />
            Published to portals
          </label>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Create" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
