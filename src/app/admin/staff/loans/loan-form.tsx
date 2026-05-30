"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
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
import { createLoanAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function LoanForm({
  staff,
  presetStaffId,
  trigger,
}: {
  staff: StaffOption[];
  presetStaffId?: string;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [staffId, setStaffId] = useState<string>(presetStaffId ?? (staff[0]?.id ?? ""));
  const [principal, setPrincipal] = useState<string>("");
  const [tenure, setTenure] = useState<string>("12");

  const monthlyEmi = principal && tenure
    ? Math.round(Number(principal) / Number(tenure))
    : 0;

  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [startYear, setStartYear] = useState<string>(String(next.getFullYear()));
  const [startMonth, setStartMonth] = useState<string>(String(next.getMonth() + 1));

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("startYear", startYear);
    formData.set("startMonth", startMonth);
    startTransition(async () => {
      const r = await createLoanAction(formData);
      if (r.ok) {
        toast.success("Loan created (status: requested)");
        setOpen(false);
        if (r.id) router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  const yearOptions = Array.from({ length: 4 }, (_, i) => now.getFullYear() + i);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>New loan / advance</SheetTitle>
            <SheetDescription>
              Creates a loan in REQUESTED status. Approve, disburse, then EMIs auto-deduct in payroll.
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
                <Label htmlFor="principal">Principal (₹)</Label>
                <Input
                  id="principal"
                  name="principal"
                  type="number"
                  min={1}
                  step="1"
                  required
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tenureMonths">Tenure (months)</Label>
                <Input
                  id="tenureMonths"
                  name="tenureMonths"
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
              EMI per month:{" "}
              <span className="font-semibold tabular-nums">
                ₹ {monthlyEmi.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start year</Label>
                <Select value={startYear} onValueChange={(v) => v && setStartYear(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Start month</Label>
                <Select value={startMonth} onValueChange={(v) => v && setStartMonth(v)}>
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
              <Textarea id="reason" name="reason" rows={2} maxLength={300} placeholder="Medical emergency, education, …" />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !staffId}>
              {pending ? "Saving…" : "Create"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
