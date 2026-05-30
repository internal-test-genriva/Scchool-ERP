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
import { createRouteAction, updateRouteAction } from "./actions";

type VehicleOpt = { id: string; number: string; name: string | null };

export type RouteFormValues = {
  id?: string;
  name?: string;
  code?: string;
  vehicleId?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  returnStartTime?: string | null;
  returnEndTime?: string | null;
  notes?: string | null;
  active?: boolean;
};

const NONE = "__none__";

export function RouteForm({
  route,
  vehicles,
  trigger,
}: {
  route?: RouteFormValues;
  vehicles: VehicleOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [vehicleId, setVehicleId] = useState(route?.vehicleId ?? NONE);
  const [active, setActive] = useState(route?.active ?? true);
  const mode = route?.id ? "edit" : "create";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (vehicleId === NONE) fd.delete("vehicleId");
    else fd.set("vehicleId", vehicleId);
    fd.set("active", active ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createRouteAction(fd)
          : await updateRouteAction(route!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Route created" : "Route updated");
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
          <SheetTitle>{mode === "create" ? "New route" : "Edit route"}</SheetTitle>
          <SheetDescription>Route timings and assigned vehicle.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input name="name" defaultValue={route?.name ?? ""} required placeholder="Route A — North" />
            </div>
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input name="code" defaultValue={route?.code ?? ""} required placeholder="RA-N" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Vehicle</Label>
            <Select value={vehicleId} onValueChange={(v) => setVehicleId(v ?? "")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>None</SelectItem>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>{v.number}{v.name ? ` — ${v.name}` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Morning start</Label>
              <Input name="startTime" type="time" defaultValue={route?.startTime ?? "07:30"} />
            </div>
            <div className="space-y-1.5">
              <Label>Morning end</Label>
              <Input name="endTime" type="time" defaultValue={route?.endTime ?? "08:30"} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Return start</Label>
              <Input name="returnStartTime" type="time" defaultValue={route?.returnStartTime ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Return end</Label>
              <Input name="returnEndTime" type="time" defaultValue={route?.returnEndTime ?? ""} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea name="notes" rows={3} defaultValue={route?.notes ?? ""} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} />
            Active route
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
