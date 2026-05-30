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
import {
  createQualificationAction,
  updateQualificationAction,
  type ActionResult,
} from "./actions";

type Q = {
  id: string;
  degree: string;
  specialization: string | null;
  institution: string | null;
  board: string | null;
  yearOfPassing: number | null;
  percentage: number | null;
  documentUrl: string | null;
};

export function QualificationForm({
  mode,
  staffId,
  qualification,
  trigger,
}: {
  mode: "create" | "edit";
  staffId: string;
  qualification?: Q;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    startTransition(async () => {
      let r: ActionResult;
      if (mode === "create") r = await createQualificationAction(formData);
      else if (qualification) r = await updateQualificationAction(qualification.id, formData);
      else r = { ok: false, error: "Missing record" };
      if (r.ok) {
        toast.success(mode === "create" ? "Qualification added" : "Updated");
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
            <SheetTitle>{mode === "create" ? "New qualification" : "Edit qualification"}</SheetTitle>
            <SheetDescription>Degree, specialization, year, score.</SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="degree">Degree</Label>
              <Input id="degree" name="degree" defaultValue={qualification?.degree ?? ""} required maxLength={80} placeholder="B.Sc., M.A., B.Ed., Ph.D." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="specialization">Specialization</Label>
              <Input id="specialization" name="specialization" defaultValue={qualification?.specialization ?? ""} maxLength={120} placeholder="Mathematics, Physics" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="institution">Institution</Label>
              <Input id="institution" name="institution" defaultValue={qualification?.institution ?? ""} maxLength={200} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="board">Board / University</Label>
              <Input id="board" name="board" defaultValue={qualification?.board ?? ""} maxLength={120} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="yearOfPassing">Year of passing</Label>
                <Input id="yearOfPassing" name="yearOfPassing" type="number" min={1900} max={2100} defaultValue={qualification?.yearOfPassing ?? ""} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="percentage">Percentage / score</Label>
                <Input id="percentage" name="percentage" type="number" step="0.01" min={0} max={100} defaultValue={qualification?.percentage ?? ""} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="documentUrl">Certificate URL</Label>
              <Input id="documentUrl" name="documentUrl" defaultValue={qualification?.documentUrl ?? ""} placeholder="https://…" />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Add" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
