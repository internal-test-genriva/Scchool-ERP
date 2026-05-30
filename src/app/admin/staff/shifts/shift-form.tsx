"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  createShiftAction,
  updateShiftAction,
  type ActionResult,
} from "./actions";

const COLORS = [
  { value: "blue",    className: "bg-blue-500" },
  { value: "emerald", className: "bg-emerald-500" },
  { value: "amber",   className: "bg-amber-500" },
  { value: "rose",    className: "bg-rose-500" },
  { value: "violet",  className: "bg-violet-500" },
  { value: "cyan",    className: "bg-cyan-500" },
  { value: "pink",    className: "bg-pink-500" },
];

type Shift = {
  id: string;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  color: string;
  active: boolean;
  notes: string | null;
};

export function ShiftForm({
  mode,
  shift,
  trigger,
}: {
  mode: "create" | "edit";
  shift?: Shift;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [color, setColor] = useState<string>(shift?.color ?? "blue");
  const [active, setActive] = useState<boolean>(shift?.active ?? true);

  function handleSubmit(formData: FormData) {
    formData.set("color", color);
    formData.set("active", active ? "true" : "false");
    startTransition(async () => {
      let r: ActionResult;
      if (mode === "create") r = await createShiftAction(formData);
      else if (shift) r = await updateShiftAction(shift.id, formData);
      else r = { ok: false, error: "Missing record" };
      if (r.ok) {
        toast.success(mode === "create" ? "Shift created" : "Updated");
        setOpen(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{mode === "create" ? "New shift" : "Edit shift"}</SheetTitle>
            <SheetDescription>
              Define start/end time and grace period for late-mark calculation.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" defaultValue={shift?.name ?? ""} required maxLength={60} placeholder="Morning" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="code">Code</Label>
                <Input id="code" name="code" defaultValue={shift?.code ?? ""} required maxLength={12} placeholder="MORN" style={{ textTransform: "uppercase" }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="startTime">Start (HH:MM)</Label>
                <Input id="startTime" name="startTime" type="time" defaultValue={shift?.startTime ?? "09:00"} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endTime">End (HH:MM)</Label>
                <Input id="endTime" name="endTime" type="time" defaultValue={shift?.endTime ?? "17:00"} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="graceMinutes">Grace minutes</Label>
              <Input id="graceMinutes" name="graceMinutes" type="number" min={0} max={120} defaultValue={shift?.graceMinutes ?? 10} />
              <p className="text-xs text-muted-foreground">
                Punch-in within this many minutes of start = on time. Beyond = late.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>Colour</Label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColor(c.value)}
                    aria-label={c.value}
                    className={cn(
                      "size-7 rounded-full ring-offset-2 ring-offset-background transition-all",
                      c.className,
                      color === c.value ? "ring-2 ring-foreground" : "hover:scale-110",
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={active} onCheckedChange={setActive} id="active" />
              <Label htmlFor="active" className="cursor-pointer text-sm">Active</Label>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={2} maxLength={300} defaultValue={shift?.notes ?? ""} />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Create" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
