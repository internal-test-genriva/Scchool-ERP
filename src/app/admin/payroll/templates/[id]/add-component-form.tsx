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
import { addTemplateComponentAction } from "../actions";

type ComponentOpt = {
  id: string;
  name: string;
  code: string;
  type: string;
  calculation: string;
  value: number;
};

export function AddComponentForm({
  templateId, availableComponents, trigger,
}: { templateId: string; availableComponents: ComponentOpt[]; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [componentId, setComponentId] = useState("");
  const [override, setOverride] = useState<string>("");

  const selected = availableComponents.find((c) => c.id === componentId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!componentId) {
      toast.error("Pick a component");
      return;
    }
    const value = override.trim() ? Number(override) : undefined;
    startTransition(async () => {
      const r = await addTemplateComponentAction(templateId, componentId, value);
      if (r.ok) {
        toast.success("Component added to template");
        setOpen(false);
        setComponentId("");
        setOverride("");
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
          <SheetTitle>Add component to template</SheetTitle>
          <SheetDescription>Pick a component and optionally override its default value for this template.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Component</Label>
            <Select value={componentId} onValueChange={(v) => setComponentId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select component" /></SelectTrigger>
              <SelectContent>
                {availableComponents.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} · {c.code} · {c.type} · {c.calculation}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableComponents.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                All components are already bound. Add new ones at Components.
              </p>
            ) : null}
          </div>
          {selected ? (
            <div className="space-y-1.5">
              <Label>Override {selected.calculation === "FIXED" ? "amount (₹)" : "percent (%)"} — optional</Label>
              <Input
                value={override}
                onChange={(e) => setOverride(e.target.value)}
                type="number"
                min={0}
                step={selected.calculation === "FIXED" ? 100 : 0.01}
                placeholder={
                  selected.calculation === "FIXED"
                    ? `Default ${(selected.value / 100).toLocaleString("en-IN")}`
                    : `Default ${(selected.value / 100).toFixed(2)}%`
                }
              />
              <p className="text-xs text-muted-foreground">
                Leave blank to use the component&apos;s own value.
              </p>
            </div>
          ) : null}
          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
