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
import { applyForLeaveAction } from "./actions";

type LeaveTypeOption = { id: string; name: string; code: string; isPaid: boolean };

const NONE = "__none__";

export function ApplyForLeaveForm({
  leaveTypes,
  trigger,
  defaultDate,
}: {
  leaveTypes: LeaveTypeOption[];
  trigger: React.ReactNode;
  defaultDate: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [leaveTypeId, setLeaveTypeId] = useState<string>(leaveTypes[0]?.id ?? "");
  const [halfDayFrom, setHalfDayFrom] = useState<string>(NONE);
  const [halfDayTo, setHalfDayTo] = useState<string>(NONE);

  function handleSubmit(formData: FormData) {
    formData.set("leaveTypeId", leaveTypeId);
    formData.set("halfDayFrom", halfDayFrom === NONE ? "" : halfDayFrom);
    formData.set("halfDayTo", halfDayTo === NONE ? "" : halfDayTo);
    startTransition(async () => {
      const r = await applyForLeaveAction(formData);
      if (r.ok) {
        toast.success(
          r.status === "APPROVED" ? "Auto-approved" : "Application submitted",
        );
        setOpen(false);
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>Apply for leave</SheetTitle>
            <SheetDescription>
              Select a leave type and date range. Half-days supported on the start
              and/or end of the range.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label>Leave type</Label>
              <Select value={leaveTypeId} onValueChange={(v) => v && setLeaveTypeId(v)}>
                <SelectTrigger><SelectValue placeholder="Pick a type" /></SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} ({t.code}){!t.isPaid ? " · unpaid" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fromDate">From</Label>
                <Input id="fromDate" name="fromDate" type="date" defaultValue={defaultDate} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="toDate">To</Label>
                <Input id="toDate" name="toDate" type="date" defaultValue={defaultDate} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First day</Label>
                <Select value={halfDayFrom} onValueChange={(v) => setHalfDayFrom(v ?? NONE)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Full day</SelectItem>
                    <SelectItem value="FIRST">Half — 1st half off</SelectItem>
                    <SelectItem value="SECOND">Half — 2nd half off</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Last day</Label>
                <Select value={halfDayTo} onValueChange={(v) => setHalfDayTo(v ?? NONE)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Full day</SelectItem>
                    <SelectItem value="FIRST">Half — 1st half off</SelectItem>
                    <SelectItem value="SECOND">Half — 2nd half off</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reason">Reason</Label>
              <Textarea id="reason" name="reason" rows={4} maxLength={500} required placeholder="Briefly explain why you need this leave" />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !leaveTypeId}>
              {pending ? "Submitting…" : "Submit application"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
