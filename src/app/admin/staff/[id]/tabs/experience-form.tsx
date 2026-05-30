"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createExperienceAction,
  updateExperienceAction,
  type ActionResult,
} from "./actions";

type Exp = {
  id: string;
  organization: string;
  designation: string;
  location: string | null;
  fromDate: Date | string;
  toDate: Date | string | null;
  isCurrent: boolean;
  responsibilities: string | null;
};

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function ExperienceForm({
  mode,
  staffId,
  experience,
  trigger,
}: {
  mode: "create" | "edit";
  staffId: string;
  experience?: Exp;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [isCurrent, setIsCurrent] = useState<boolean>(experience?.isCurrent ?? false);

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("isCurrent", isCurrent ? "true" : "false");
    startTransition(async () => {
      let r: ActionResult;
      if (mode === "create") r = await createExperienceAction(formData);
      else if (experience) r = await updateExperienceAction(experience.id, formData);
      else r = { ok: false, error: "Missing record" };
      if (r.ok) {
        toast.success(mode === "create" ? "Experience added" : "Updated");
        setOpen(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{mode === "create" ? "New experience" : "Edit experience"}</SheetTitle>
            <SheetDescription>Previous (or current) job. Mark as current if it's ongoing.</SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="organization">Organization</Label>
              <Input id="organization" name="organization" defaultValue={experience?.organization ?? ""} required maxLength={200} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="designation">Designation</Label>
                <Input id="designation" name="designation" defaultValue={experience?.designation ?? ""} required maxLength={120} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" defaultValue={experience?.location ?? ""} maxLength={120} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fromDate">From</Label>
                <Input id="fromDate" name="fromDate" type="date" defaultValue={toDateInput(experience?.fromDate)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="toDate">To</Label>
                <Input id="toDate" name="toDate" type="date" defaultValue={toDateInput(experience?.toDate)} disabled={isCurrent} />
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={isCurrent} onCheckedChange={setIsCurrent} id="isCurrent" />
              <Label htmlFor="isCurrent" className="cursor-pointer text-sm">Currently working here</Label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="responsibilities">Key responsibilities</Label>
              <Textarea id="responsibilities" name="responsibilities" defaultValue={experience?.responsibilities ?? ""} rows={4} maxLength={2000} />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Add" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
