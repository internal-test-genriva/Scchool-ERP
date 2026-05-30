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
import { createVehicleAction, updateVehicleAction } from "./actions";

type DriverOpt = { id: string; firstName: string; lastName: string; designation: string | null };

export type VehicleFormValues = {
  id?: string;
  number?: string;
  name?: string | null;
  type?: string;
  capacity?: number;
  model?: string | null;
  make?: string | null;
  yearOfManufacture?: number | null;
  insuranceExpiry?: Date | string | null;
  fitnessExpiry?: Date | string | null;
  pucExpiry?: Date | string | null;
  driverId?: string | null;
  conductorId?: string | null;
  status?: string;
  notes?: string | null;
};

const NONE = "__none__";

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function VehicleForm({
  vehicle,
  drivers,
  trigger,
}: {
  vehicle?: VehicleFormValues;
  drivers: DriverOpt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [type, setType] = useState(vehicle?.type ?? "BUS");
  const [status, setStatus] = useState(vehicle?.status ?? "ACTIVE");
  const [driverId, setDriverId] = useState(vehicle?.driverId ?? NONE);
  const [conductorId, setConductorId] = useState(vehicle?.conductorId ?? NONE);

  const mode = vehicle?.id ? "edit" : "create";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("type", type);
    fd.set("status", status);
    if (driverId === NONE) fd.delete("driverId");
    else fd.set("driverId", driverId);
    if (conductorId === NONE) fd.delete("conductorId");
    else fd.set("conductorId", conductorId);

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createVehicleAction(fd)
          : await updateVehicleAction(vehicle!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Vehicle added" : "Vehicle updated");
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
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New vehicle" : "Edit vehicle"}</SheetTitle>
          <SheetDescription>School bus / van / auto details and statutory dates.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Registration number</Label>
              <Input name="number" defaultValue={vehicle?.number ?? ""} required placeholder="MH 12 AB 1234" />
            </div>
            <div className="space-y-1.5">
              <Label>Vehicle name</Label>
              <Input name="name" defaultValue={vehicle?.name ?? ""} placeholder="School bus 1" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BUS">Bus</SelectItem>
                  <SelectItem value="VAN">Van</SelectItem>
                  <SelectItem value="AUTO">Auto</SelectItem>
                  <SelectItem value="TEMPO">Tempo</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Capacity</Label>
              <Input name="capacity" type="number" min={1} max={200} defaultValue={vehicle?.capacity ?? 40} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="RETIRED">Retired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Make</Label>
              <Input name="make" defaultValue={vehicle?.make ?? ""} placeholder="Tata" />
            </div>
            <div className="space-y-1.5">
              <Label>Model</Label>
              <Input name="model" defaultValue={vehicle?.model ?? ""} placeholder="Starbus" />
            </div>
            <div className="space-y-1.5">
              <Label>Year</Label>
              <Input name="yearOfManufacture" type="number" min={1980} max={2100} defaultValue={vehicle?.yearOfManufacture ?? ""} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Insurance expiry</Label>
              <Input name="insuranceExpiry" type="date" defaultValue={toDateInput(vehicle?.insuranceExpiry)} />
            </div>
            <div className="space-y-1.5">
              <Label>Fitness expiry</Label>
              <Input name="fitnessExpiry" type="date" defaultValue={toDateInput(vehicle?.fitnessExpiry)} />
            </div>
            <div className="space-y-1.5">
              <Label>PUC expiry</Label>
              <Input name="pucExpiry" type="date" defaultValue={toDateInput(vehicle?.pucExpiry)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Driver</Label>
              <Select value={driverId} onValueChange={(v) => setDriverId(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {drivers.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.firstName} {d.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Conductor</Label>
              <Select value={conductorId} onValueChange={(v) => setConductorId(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {drivers.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.firstName} {d.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea name="notes" rows={3} defaultValue={vehicle?.notes ?? ""} />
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
