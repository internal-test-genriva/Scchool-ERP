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
import { createComponentAction, updateComponentAction } from "./actions";

export type ComponentFormValues = {
  id?: string;
  name?: string;
  code?: string;
  type?: string;
  calculation?: string;
  valueRupeesOrPercent?: number;
  taxable?: boolean;
  description?: string | null;
  sortOrder?: number;
  active?: boolean;
};

export function ComponentForm({
  component, trigger,
}: { component?: ComponentFormValues; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = component?.id ? "edit" : "create";

  const [type, setType] = useState(component?.type ?? "EARNING");
  const [calculation, setCalculation] = useState(component?.calculation ?? "FIXED");
  const [taxable, setTaxable] = useState(component?.taxable ?? true);
  const [active, setActive] = useState(component?.active ?? true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("type", type);
    fd.set("calculation", calculation);
    fd.set("taxable", taxable ? "true" : "false");
    fd.set("active", active ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createComponentAction(fd)
          : await updateComponentAction(component!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Component added" : "Component updated");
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
          <SheetTitle>{mode === "create" ? "New salary component" : "Edit component"}</SheetTitle>
          <SheetDescription>
            FIXED stores rupees as paise. PERCENT_BASIC / PERCENT_GROSS stores a percentage of basic / gross.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input name="name" defaultValue={component?.name ?? ""} required placeholder="HRA" />
            </div>
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input name="code" defaultValue={component?.code ?? ""} required placeholder="HRA" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "EARNING")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EARNING">Earning</SelectItem>
                  <SelectItem value="DEDUCTION">Deduction</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Calculation</Label>
              <Select value={calculation} onValueChange={(v) => setCalculation(v ?? "FIXED")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FIXED">Fixed amount (₹)</SelectItem>
                  <SelectItem value="PERCENT_BASIC">% of Basic</SelectItem>
                  <SelectItem value="PERCENT_GROSS">% of Gross</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{calculation === "FIXED" ? "Amount (₹)" : "Percent (%)"}</Label>
              <Input
                name="valueRupeesOrPercent"
                type="number"
                step={calculation === "FIXED" ? 100 : 0.01}
                min={0}
                defaultValue={component?.valueRupeesOrPercent ?? 0}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Sort order</Label>
              <Input name="sortOrder" type="number" min={0} defaultValue={component?.sortOrder ?? 100} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={3} defaultValue={component?.description ?? ""} />
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={taxable} onCheckedChange={(v) => setTaxable(v === true)} />
              Taxable
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} />
              Active
            </label>
          </div>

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
