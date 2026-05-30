"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { upsertOverrideAction } from "./actions";

type CompOpt = { id: string; name: string; code: string; calculation: string; value: number };

export function OverrideForm({
  staffId, allComponents,
}: { staffId: string; allComponents: CompOpt[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [componentId, setComponentId] = useState("");
  const [value, setValue] = useState("");

  const selected = allComponents.find((c) => c.id === componentId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!componentId) {
      toast.error("Pick a component");
      return;
    }
    const fd = new FormData();
    fd.set("staffId", staffId);
    fd.set("componentId", componentId);
    fd.set("valueRupeesOrPercent", value);
    startTransition(async () => {
      const r = await upsertOverrideAction(fd);
      if (r.ok) {
        toast.success("Override saved");
        setOpen(false);
        setComponentId("");
        setValue("");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline"><PlusIcon className="size-3.5" />Override component</Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Override / add component for this staff</SheetTitle>
          <SheetDescription>
            Pick a component and set the value just for this employee. This wins over the template&apos;s value.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Component</Label>
            <Select value={componentId} onValueChange={(v) => setComponentId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Pick component" /></SelectTrigger>
              <SelectContent>
                {allComponents.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name} · {c.code} · {c.calculation}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selected ? (
            <div className="space-y-1.5">
              <Label>{selected.calculation === "FIXED" ? "Amount (₹)" : "Percent (%)"}</Label>
              <Input
                type="number"
                step={selected.calculation === "FIXED" ? 100 : 0.01}
                min={0}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
              />
            </div>
          ) : null}
          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save override"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
