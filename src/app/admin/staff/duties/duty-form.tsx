"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MultiSelectChips } from "@/components/multi-select-chips";
import { createDutyAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

const TYPES = [
  { value: "EXAM_INVIGILATION", label: "Exam invigilation" },
  { value: "EVENT",             label: "Event" },
  { value: "SUBSTITUTION",      label: "Substitute teacher" },
  { value: "OTHER",             label: "Other" },
];

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export function DutyForm({
  staff,
  trigger,
}: {
  staff: StaffOption[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<string>("EXAM_INVIGILATION");
  const [staffIds, setStaffIds] = useState<string[]>([]);

  function handleSubmit(formData: FormData) {
    formData.set("type", type);
    formData.delete("staffIds");
    for (const id of staffIds) formData.append("staffIds", id);
    startTransition(async () => {
      const r = await createDutyAction(formData);
      if (r.ok) {
        if (r.conflicts && r.conflicts.length > 0) {
          toast.warning(
            `Duty created, but ${r.conflicts.length} conflict${r.conflicts.length === 1 ? "" : "s"} detected. Review on the list.`,
          );
        } else {
          toast.success("Duty assigned");
        }
        setOpen(false);
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-lg">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>New duty</SheetTitle>
            <SheetDescription>
              Assign exam invigilation, event duty, or a substitute teacher to one or more staff.
              Conflicts with existing duties at the same time are flagged automatically.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={120} placeholder="Class 10 Maths exam" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => v && setType(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="date">Date</Label>
                <Input id="date" name="date" type="date" defaultValue={todayISO()} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="startTime">Start time</Label>
                <Input id="startTime" name="startTime" type="time" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endTime">End time</Label>
                <Input id="endTime" name="endTime" type="time" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <Input id="location" name="location" maxLength={200} placeholder="Hall A, Room 12, etc." />
            </div>

            <div className="space-y-1.5">
              <Label>Staff on duty</Label>
              <MultiSelectChips
                name="_internal_staffIds"
                value={staffIds}
                onChange={setStaffIds}
                options={staff.map((s) => ({
                  value: s.id,
                  label: `${s.firstName} ${s.lastName} · ${s.employeeNo}`,
                }))}
                placeholder="Pick staff"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={3} maxLength={500} />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending || staffIds.length === 0}>
              {pending ? "Saving…" : "Save duty"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
