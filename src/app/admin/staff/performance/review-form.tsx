"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { createReviewAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

const NONE = "__none__";

const RATING_LABEL: Record<string, string> = {
  EXCEEDS: "Exceeds expectations",
  MEETS: "Meets expectations",
  PARTIALLY_MEETS: "Partially meets",
  NEEDS_IMPROVEMENT: "Needs improvement",
};

export function ReviewForm({
  staff,
  trigger,
  presetStaffId,
}: {
  staff: StaffOption[];
  trigger: React.ReactNode;
  presetStaffId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [staffId, setStaffId] = useState<string>(presetStaffId ?? (staff[0]?.id ?? ""));
  const [reviewerId, setReviewerId] = useState<string>(NONE);
  const [rating, setRating] = useState<string>("MEETS");

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("reviewerId", reviewerId === NONE ? "" : reviewerId);
    formData.set("rating", rating);
    startTransition(async () => {
      const r = await createReviewAction(formData);
      if (r.ok) {
        toast.success("Review saved");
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
            <SheetTitle>New performance review</SheetTitle>
            <SheetDescription>
              Capture rating + strengths + areas to improve for a staff member.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label>Staff</Label>
              <Select value={staffId} onValueChange={(v) => v && setStaffId(v)}>
                <SelectTrigger><SelectValue placeholder="Select staff" /></SelectTrigger>
                <SelectContent>
                  {staff.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} · {s.employeeNo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Reviewer (optional)</Label>
              <Select value={reviewerId} onValueChange={(v) => setReviewerId(v ?? NONE)}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {staff.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} · {s.employeeNo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="period">Period</Label>
                <Input id="period" name="period" placeholder="2026-Q1" required maxLength={40} />
              </div>
              <div className="space-y-1.5">
                <Label>Rating</Label>
                <Select value={rating} onValueChange={(v) => v && setRating(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(RATING_LABEL).map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="strengths">Strengths</Label>
              <Textarea id="strengths" name="strengths" rows={3} maxLength={2000} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="improvements">Areas to improve</Label>
              <Textarea id="improvements" name="improvements" rows={3} maxLength={2000} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={2} maxLength={2000} />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !staffId}>
              {pending ? "Saving…" : "Save review"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
