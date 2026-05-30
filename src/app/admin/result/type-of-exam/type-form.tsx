"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createTypeOfExamAction, updateTypeOfExamAction } from "./actions";

export type TypeFormValues = {
  id?: string;
  name?: string;
  code?: string;
  description?: string | null;
  weightage?: number;
  sortOrder?: number;
  active?: boolean;
};

export function TypeOfExamForm({ row, trigger }: { row?: TypeFormValues; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useState(row?.active ?? true);
  const mode = row?.id ? "edit" : "create";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("active", active ? "true" : "false");
    startTransition(async () => {
      const r = mode === "create"
        ? await createTypeOfExamAction(fd)
        : await updateTypeOfExamAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New exam type" : "Edit exam type"}</SheetTitle>
          <SheetDescription>e.g. Unit Test, Quarterly, Half-Yearly, Final, Pre-board.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label>Name</Label>
              <Input name="name" defaultValue={row?.name ?? ""} required placeholder="Unit Test 1" />
            </div>
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input name="code" defaultValue={row?.code ?? ""} required placeholder="UT1" />
            </div>
            <div className="space-y-1.5">
              <Label>Weightage</Label>
              <Input name="weightage" type="number" step="0.05" defaultValue={row?.weightage ?? 1} />
            </div>
            <div className="space-y-1.5">
              <Label>Sort order</Label>
              <Input name="sortOrder" type="number" defaultValue={row?.sortOrder ?? 100} />
            </div>
            <div className="flex items-end gap-2">
              <Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} id="active" />
              <Label htmlFor="active">Active</Label>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={2} defaultValue={row?.description ?? ""} />
          </div>
          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Create" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
