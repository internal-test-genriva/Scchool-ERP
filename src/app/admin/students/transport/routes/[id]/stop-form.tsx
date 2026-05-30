"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createStopAction, updateStopAction } from "../../actions";

export type StopFormValues = {
  id?: string;
  routeId: string;
  name?: string;
  sequence?: number;
  pickupTime?: string | null;
  dropTime?: string | null;
  fareRupees?: number;
  landmark?: string | null;
};

export function StopForm({
  routeId, stop, trigger,
}: { routeId: string; stop?: StopFormValues; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = stop?.id ? "edit" : "create";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("routeId", routeId);

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createStopAction(fd)
          : await updateStopAction(stop!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Stop added" : "Stop updated");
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
          <SheetTitle>{mode === "create" ? "New stop" : "Edit stop"}</SheetTitle>
          <SheetDescription>Stop on this route with pickup/drop time and monthly fare.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label>Stop name</Label>
              <Input name="name" defaultValue={stop?.name ?? ""} required placeholder="MG Road" />
            </div>
            <div className="space-y-1.5">
              <Label>Sequence</Label>
              <Input name="sequence" type="number" min={1} defaultValue={stop?.sequence ?? 1} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Pickup time</Label>
              <Input name="pickupTime" type="time" defaultValue={stop?.pickupTime ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Drop time</Label>
              <Input name="dropTime" type="time" defaultValue={stop?.dropTime ?? ""} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Monthly fare (₹)</Label>
            <Input name="fareRupees" type="number" min={0} step={50} defaultValue={stop?.fareRupees ?? 0} required />
          </div>

          <div className="space-y-1.5">
            <Label>Landmark</Label>
            <Input name="landmark" defaultValue={stop?.landmark ?? ""} placeholder="Near Big Bazaar" />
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
