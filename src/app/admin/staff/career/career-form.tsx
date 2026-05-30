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
import { createCareerEventAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

const TYPES = [
  { value: "JOIN",        label: "Joined" },
  { value: "PROMOTION",   label: "Promotion" },
  { value: "INCREMENT",   label: "Salary increment" },
  { value: "TRANSFER",    label: "Transfer" },
  { value: "ROLE_CHANGE", label: "Role change" },
  { value: "SEPARATION",  label: "Separation" },
  { value: "OTHER",       label: "Other" },
];

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export function CareerForm({
  staff,
  presetStaffId,
  trigger,
}: {
  staff: StaffOption[];
  presetStaffId?: string;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [staffId, setStaffId] = useState<string>(presetStaffId ?? (staff[0]?.id ?? ""));
  const [type, setType] = useState<string>("PROMOTION");

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("type", type);
    startTransition(async () => {
      const r = await createCareerEventAction(formData);
      if (r.ok) {
        toast.success("Event recorded");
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
            <SheetTitle>New career event</SheetTitle>
            <SheetDescription>
              Promotions, increments, transfers, role changes — captured on a timeline.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="space-y-1.5">
              <Label>Staff</Label>
              <Select value={staffId} onValueChange={(v) => v && setStaffId(v)}>
                <SelectTrigger><SelectValue placeholder="Pick staff" /></SelectTrigger>
                <SelectContent>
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
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => v && setType(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="effectiveDate">Effective date</Label>
                <Input id="effectiveDate" name="effectiveDate" type="date" defaultValue={todayISO()} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fromValue">From</Label>
                <Input id="fromValue" name="fromValue" maxLength={200} placeholder="Teacher" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="toValue">To</Label>
                <Input id="toValue" name="toValue" maxLength={200} placeholder="Senior Teacher" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={3} maxLength={500} />
            </div>
          </div>
          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending || !staffId}>{pending ? "Saving…" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
