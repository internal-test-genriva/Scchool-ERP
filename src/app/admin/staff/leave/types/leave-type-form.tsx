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
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  createLeaveTypeAction,
  updateLeaveTypeAction,
  type ActionResult,
} from "./actions";

type LT = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  color: string;
  isPaid: boolean;
  sortOrder: number;
  active: boolean;
};

const COLORS = [
  { value: "blue", className: "bg-blue-500" },
  { value: "emerald", className: "bg-emerald-500" },
  { value: "amber", className: "bg-amber-500" },
  { value: "rose", className: "bg-rose-500" },
  { value: "violet", className: "bg-violet-500" },
  { value: "cyan", className: "bg-cyan-500" },
  { value: "pink", className: "bg-pink-500" },
];

export function LeaveTypeForm({
  mode,
  leaveType,
  trigger,
}: {
  mode: "create" | "edit";
  leaveType?: LT;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [color, setColor] = useState<string>(leaveType?.color ?? "blue");
  const [isPaid, setIsPaid] = useState<boolean>(leaveType?.isPaid ?? true);
  const [active, setActive] = useState<boolean>(leaveType?.active ?? true);

  function handleSubmit(formData: FormData) {
    formData.set("color", color);
    formData.set("isPaid", isPaid ? "true" : "false");
    formData.set("active", active ? "true" : "false");
    startTransition(async () => {
      let r: ActionResult;
      if (mode === "create") r = await createLeaveTypeAction(formData);
      else if (leaveType) r = await updateLeaveTypeAction(leaveType.id, formData);
      else r = { ok: false, error: "Missing record" };
      if (r.ok) {
        toast.success(mode === "create" ? "Leave type created" : "Updated");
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
            <SheetTitle>
              {mode === "create" ? "New leave type" : "Edit leave type"}
            </SheetTitle>
            <SheetDescription>
              Define a type of leave staff can apply for (CL, SL, PL, etc.).
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={leaveType?.name ?? ""} placeholder="Casual Leave" required maxLength={60} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="code">Code</Label>
              <Input
                id="code"
                name="code"
                defaultValue={leaveType?.code ?? ""}
                placeholder="CL"
                required
                maxLength={8}
                style={{ textTransform: "uppercase" }}
              />
              <p className="text-xs text-muted-foreground">
                Short, uppercase: CL, SL, PL, ML, COMP.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" defaultValue={leaveType?.description ?? ""} rows={2} maxLength={300} />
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sortOrder">Sort order</Label>
                <Input id="sortOrder" name="sortOrder" type="number" min={0} max={9999} defaultValue={leaveType?.sortOrder ?? 100} />
              </div>
              <div className="space-y-1.5">
                <Label>Paid leave?</Label>
                <div className="flex h-9 items-center gap-2 rounded-md border border-border px-3">
                  <Switch checked={isPaid} onCheckedChange={setIsPaid} id="isPaid" />
                  <span className="text-sm">{isPaid ? "Paid" : "Unpaid"}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={active} onCheckedChange={setActive} id="active" />
              <Label htmlFor="active" className="cursor-pointer text-sm">
                Active (visible to staff when applying)
              </Label>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
