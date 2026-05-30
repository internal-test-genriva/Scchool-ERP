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
import { createAdjustmentAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

const KINDS = [
  { value: "BONUS",         label: "Bonus (added to payroll)" },
  { value: "REIMBURSEMENT", label: "Reimbursement (added to payroll)" },
  { value: "DEDUCTION",     label: "One-off deduction" },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function AdjustmentForm({
  staff,
  presetStaffId,
  defaultYear,
  defaultMonth,
  trigger,
}: {
  staff: StaffOption[];
  presetStaffId?: string;
  defaultYear: number;
  defaultMonth: number;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [staffId, setStaffId] = useState<string>(presetStaffId ?? (staff[0]?.id ?? ""));
  const [kind, setKind] = useState<string>("BONUS");
  const [year, setYear] = useState<string>(String(defaultYear));
  const [month, setMonth] = useState<string>(String(defaultMonth));

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("kind", kind);
    formData.set("year", year);
    formData.set("month", month);
    startTransition(async () => {
      const r = await createAdjustmentAction(formData);
      if (r.ok) {
        toast.success("Adjustment saved — applies next time you generate payroll for this month");
        setOpen(false);
      } else {
        toast.error(r.error);
      }
    });
  }

  const yearOptions = Array.from({ length: 4 }, (_, i) => defaultYear - 1 + i);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>New payroll adjustment</SheetTitle>
            <SheetDescription>
              One-off bonus, reimbursement, or deduction for a specific month.
              Applied automatically when you generate (or re-generate) that month's payroll.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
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
                <Label>Kind</Label>
                <Select value={kind} onValueChange={(v) => v && setKind(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {KINDS.map((k) => (
                      <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="amount">Amount (₹)</Label>
                <Input id="amount" name="amount" type="number" min={1} step="0.01" required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Year</Label>
                <Select value={year} onValueChange={(v) => v && setYear(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Month</Label>
                <Select value={month} onValueChange={(v) => v && setMonth(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m, i) => (
                      <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reason">Reason</Label>
              <Textarea id="reason" name="reason" required maxLength={300} rows={3} placeholder="Project bonus, travel reimbursement, late deduction…" />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !staffId}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
