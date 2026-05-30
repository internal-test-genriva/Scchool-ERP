"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ZapIcon } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { MultiSelectChips } from "@/components/multi-select-chips";
import { bulkAssignAction } from "./actions";

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };
type ShiftOption = { id: string; name: string; code: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export function BulkAssignForm({
  staff,
  shifts,
}: {
  staff: StaffOption[];
  shifts: ShiftOption[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [shiftId, setShiftId] = useState<string>(shifts[0]?.id ?? "");
  const [staffIds, setStaffIds] = useState<string[]>([]);
  const [skipOffs, setSkipOffs] = useState<boolean>(true);

  function handleSubmit(formData: FormData) {
    formData.set("shiftId", shiftId);
    formData.set("skipWeeklyOffs", skipOffs ? "true" : "false");
    // Clear and re-add staffIds for getAll() compat
    formData.delete("staffIds");
    for (const id of staffIds) formData.append("staffIds", id);

    startTransition(async () => {
      const r = await bulkAssignAction(formData);
      if (r.ok) {
        toast.success(r.message ?? "Assigned");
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
          Bulk assign
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-lg">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>Bulk assign shift</SheetTitle>
            <SheetDescription>
              Assign one shift to a group of staff for a date range. Re-running overwrites existing assignments in the range.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label>Shift</Label>
              <Select value={shiftId} onValueChange={(v) => v && setShiftId(v)}>
                <SelectTrigger><SelectValue placeholder="Pick a shift" /></SelectTrigger>
                <SelectContent>
                  {shifts.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Staff</Label>
              <MultiSelectChips
                name="_staffIds_internal"
                value={staffIds}
                onChange={setStaffIds}
                options={staff.map((s) => ({
                  value: s.id,
                  label: `${s.firstName} ${s.lastName} · ${s.employeeNo}`,
                }))}
                placeholder="Pick staff"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fromDate">From</Label>
                <Input id="fromDate" name="fromDate" type="date" defaultValue={todayISO()} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="toDate">To</Label>
                <Input id="toDate" name="toDate" type="date" defaultValue={todayISO()} required />
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={skipOffs} onCheckedChange={setSkipOffs} id="skipOffs" />
              <Label htmlFor="skipOffs" className="cursor-pointer text-sm">Skip Sundays</Label>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending || !shiftId || staffIds.length === 0}>
              {pending ? "Assigning…" : "Assign"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
