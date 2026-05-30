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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createAcademicYearAction,
  updateAcademicYearAction,
  type ActionResult,
} from "./actions";

type Year = {
  id: string;
  name: string;
  startDate: Date | string;
  endDate: Date | string;
};

function toDateInput(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const iso = date.toISOString();
  return iso.slice(0, 10);
}

export function AcademicYearForm({
  mode,
  year,
  trigger,
}: {
  mode: "create" | "edit";
  year?: Year;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      let result: ActionResult;
      if (mode === "create") {
        result = await createAcademicYearAction(formData);
      } else if (year) {
        result = await updateAcademicYearAction(year.id, formData);
      } else {
        result = { ok: false, error: "Missing record" };
      }

      if (result.ok) {
        toast.success(mode === "create" ? "Academic year created" : "Changes saved");
        setOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form
          action={handleSubmit}
          className="flex h-full flex-col"
        >
          <SheetHeader>
            <SheetTitle>
              {mode === "create" ? "New academic year" : "Edit academic year"}
            </SheetTitle>
            <SheetDescription>
              Academic years group enrolments, attendance, fees, and exams.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                defaultValue={year?.name ?? ""}
                placeholder="2026-27"
                required
                minLength={3}
                maxLength={20}
              />
              <p className="text-xs text-muted-foreground">
                A short label like “2026-27”.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="startDate">Start date</Label>
                <Input
                  id="startDate"
                  name="startDate"
                  type="date"
                  defaultValue={year ? toDateInput(year.startDate) : ""}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endDate">End date</Label>
                <Input
                  id="endDate"
                  name="endDate"
                  type="date"
                  defaultValue={year ? toDateInput(year.endDate) : ""}
                  required
                />
              </div>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create" : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
