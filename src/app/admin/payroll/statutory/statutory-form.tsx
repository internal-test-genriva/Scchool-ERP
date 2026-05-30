"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createStatutoryAction, updateStatutoryAction } from "./actions";

export type StatutoryFormValues = {
  id?: string;
  name?: string;
  code?: string;
  kind?: string;
  employeeRatePercent?: number;
  employerRatePercent?: number;
  ceilingRupees?: number | null;
  thresholdRupees?: number | null;
  appliesTo?: string;
  description?: string | null;
  active?: boolean;
};

export function StatutoryForm({
  statutory, trigger,
}: { statutory?: StatutoryFormValues; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = statutory?.id ? "edit" : "create";

  const [kind, setKind] = useState(statutory?.kind ?? "PF");
  const [appliesTo, setAppliesTo] = useState(statutory?.appliesTo ?? "BASIC");
  const [active, setActive] = useState(statutory?.active ?? true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("kind", kind);
    fd.set("appliesTo", appliesTo);
    fd.set("active", active ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createStatutoryAction(fd)
          : await updateStatutoryAction(statutory!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Deduction added" : "Updated");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New statutory deduction" : "Edit deduction"}</SheetTitle>
          <SheetDescription>
            Employee rate is deducted from salary. Employer rate is the employer&apos;s contribution for reporting.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input name="name" defaultValue={statutory?.name ?? ""} required placeholder="Provident Fund" />
            </div>
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input name="code" defaultValue={statutory?.code ?? ""} required placeholder="PF" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kind</Label>
              <Select value={kind} onValueChange={(v) => setKind(v ?? "PF")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PF">PF (Provident Fund)</SelectItem>
                  <SelectItem value="ESI">ESI (Employee State Insurance)</SelectItem>
                  <SelectItem value="PT">PT (Professional Tax)</SelectItem>
                  <SelectItem value="TDS">TDS (Income Tax)</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Applies to</Label>
              <Select value={appliesTo} onValueChange={(v) => setAppliesTo(v ?? "BASIC")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BASIC">Basic salary</SelectItem>
                  <SelectItem value="GROSS">Gross salary</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Employee rate (%)</Label>
              <Input name="employeeRatePercent" type="number" step={0.01} min={0} defaultValue={statutory?.employeeRatePercent ?? 0} required />
            </div>
            <div className="space-y-1.5">
              <Label>Employer rate (%)</Label>
              <Input name="employerRatePercent" type="number" step={0.01} min={0} defaultValue={statutory?.employerRatePercent ?? 0} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Ceiling (₹) — optional</Label>
              <Input name="ceilingRupees" type="number" min={0} defaultValue={statutory?.ceilingRupees ?? ""} placeholder="15000" />
            </div>
            <div className="space-y-1.5">
              <Label>Threshold (₹) — optional</Label>
              <Input name="thresholdRupees" type="number" min={0} defaultValue={statutory?.thresholdRupees ?? ""} placeholder="21000" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={statutory?.description ?? ""} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} />
            Active
          </label>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
