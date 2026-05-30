"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ZapIcon } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { generatePayrollAction } from "./actions";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function GeneratePayrollForm({
  defaultYear,
  defaultMonth,
}: {
  defaultYear: number;
  defaultMonth: number;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [year, setYear] = useState<string>(String(defaultYear));
  const [month, setMonth] = useState<string>(String(defaultMonth));

  const yearOptions = Array.from({ length: 6 }, (_, i) => defaultYear - 2 + i);

  function handleSubmit(formData: FormData) {
    formData.set("year", year);
    formData.set("month", month);
    startTransition(async () => {
      const r = await generatePayrollAction(formData);
      if (r.ok) {
        toast.success(r.message ?? "Payroll generated");
        setOpen(false);
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button>
          <ZapIcon className="size-4" />
          Generate payroll
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>Generate monthly payroll</SheetTitle>
            <SheetDescription>
              Creates draft payroll rows for every active staff member, using their
              current salary structure and attendance for the month. Already paid /
              approved rows are skipped.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="space-y-1.5">
              <Label>Year</Label>
              <Select value={year} onValueChange={(v) => setYear(v ?? String(defaultYear))}>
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
              <Select value={month} onValueChange={(v) => setMonth(v ?? String(defaultMonth))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS.map((label, i) => (
                    <SelectItem key={i} value={String(i + 1)}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Generating…" : "Generate"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
