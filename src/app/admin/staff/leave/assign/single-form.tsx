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
import { assignSingleAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };
type LeaveTypeOption = { id: string; name: string; code: string };

export function SingleAssignForm({
  staff,
  leaveTypes,
  defaultYear,
  trigger,
}: {
  staff: StaffOption[];
  leaveTypes: LeaveTypeOption[];
  defaultYear: number;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [staffId, setStaffId] = useState<string>(staff[0]?.id ?? "");
  const [leaveTypeId, setLeaveTypeId] = useState<string>(leaveTypes[0]?.id ?? "");

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("leaveTypeId", leaveTypeId);
    startTransition(async () => {
      const r = await assignSingleAction(formData);
      if (r.ok) {
        toast.success("Quota assigned");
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
            <SheetTitle>Assign leave quota</SheetTitle>
            <SheetDescription>
              Allocate leave days for one staff member, one type, one year.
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

            <div className="space-y-1.5">
              <Label>Leave type</Label>
              <Select value={leaveTypeId} onValueChange={(v) => v && setLeaveTypeId(v)}>
                <SelectTrigger><SelectValue placeholder="Pick type" /></SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} ({t.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="year">Year</Label>
                <Input id="year" name="year" type="number" min={2000} max={2100} defaultValue={defaultYear} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="allocated">Days allocated</Label>
                <Input id="allocated" name="allocated" type="number" min={0} max={365} step="0.5" defaultValue={12} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carryForwardFromPrevious">Carry-forward from previous year</Label>
              <Input id="carryForwardFromPrevious" name="carryForwardFromPrevious" type="number" min={0} max={365} step="0.5" defaultValue={0} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea id="notes" name="notes" maxLength={300} rows={2} />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !staffId || !leaveTypeId}>
              {pending ? "Saving…" : "Assign"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
