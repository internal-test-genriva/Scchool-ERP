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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bulkAssignAction } from "./actions";

type LeaveTypeOption = { id: string; name: string; code: string };
type DepartmentOption = { id: string; name: string };
type DesignationOption = string;

type Scope = "ALL" | "DEPARTMENT" | "DESIGNATION";

export function BulkAssignForm({
  leaveTypes,
  departments,
  designations,
  defaultYear,
}: {
  leaveTypes: LeaveTypeOption[];
  departments: DepartmentOption[];
  designations: DesignationOption[];
  defaultYear: number;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [leaveTypeId, setLeaveTypeId] = useState<string>(leaveTypes[0]?.id ?? "");
  const [scope, setScope] = useState<Scope>("ALL");
  const [departmentId, setDepartmentId] = useState<string>(departments[0]?.id ?? "");
  const [designation, setDesignation] = useState<string>(designations[0] ?? "");

  function handleSubmit(formData: FormData) {
    formData.set("leaveTypeId", leaveTypeId);
    formData.set("scope", scope);
    if (scope === "DEPARTMENT") formData.set("departmentId", departmentId);
    else if (scope === "DESIGNATION") formData.set("designation", designation);

    startTransition(async () => {
      const r = await bulkAssignAction(formData);
      if (r.ok) {
        toast.success(r.message ?? "Bulk assigned");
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
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>Bulk assign quota</SheetTitle>
            <SheetDescription>
              Allocate the same number of days to a group of staff in one go.
              Re-running this overwrites existing allocations for the same year+type.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label>Leave type</Label>
              <Select value={leaveTypeId} onValueChange={(v) => v && setLeaveTypeId(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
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
                <Label htmlFor="allocated">Days per staff</Label>
                <Input id="allocated" name="allocated" type="number" min={0} max={365} step="0.5" defaultValue={12} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Apply to</Label>
              <Select value={scope} onValueChange={(v) => v && setScope(v as Scope)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All active staff</SelectItem>
                  <SelectItem value="DEPARTMENT">A department</SelectItem>
                  <SelectItem value="DESIGNATION">A designation</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {scope === "DEPARTMENT" ? (
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={departmentId} onValueChange={(v) => v && setDepartmentId(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {scope === "DESIGNATION" ? (
              <div className="space-y-1.5">
                <Label>Designation</Label>
                <Select value={designation} onValueChange={(v) => v && setDesignation(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {designations.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !leaveTypeId}>
              {pending ? "Assigning…" : "Assign"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
