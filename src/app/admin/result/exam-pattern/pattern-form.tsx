"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createPatternAction, updatePatternAction } from "./actions";

export type PatternFormValues = {
  id?: string; name?: string; code?: string;
  description?: string | null;
  theoryMarks?: number; practicalMarks?: number;
  internalMarks?: number; totalMarks?: number; passMarks?: number;
};

export function PatternForm({ row, trigger }: { row?: PatternFormValues; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [theory, setTheory] = useState(row?.theoryMarks ?? 80);
  const [practical, setPractical] = useState(row?.practicalMarks ?? 0);
  const [internal, setInternal] = useState(row?.internalMarks ?? 20);
  const mode = row?.id ? "edit" : "create";
  const computedTotal = (theory || 0) + (practical || 0) + (internal || 0);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("theoryMarks", String(theory));
    fd.set("practicalMarks", String(practical));
    fd.set("internalMarks", String(internal));
    fd.set("totalMarks", String(computedTotal));
    startTransition(async () => {
      const r = mode === "create"
        ? await createPatternAction(fd)
        : await updatePatternAction(row!.id!, fd);
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New exam pattern" : "Edit pattern"}</SheetTitle>
          <SheetDescription>Define theory / practical / internal marks split.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label>Pattern name</Label>
              <Input name="name" defaultValue={row?.name ?? ""} required placeholder="Theory + Practical 100" />
            </div>
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input name="code" defaultValue={row?.code ?? ""} required placeholder="TP100" />
            </div>
            <div className="space-y-1.5">
              <Label>Pass marks</Label>
              <Input name="passMarks" type="number" defaultValue={row?.passMarks ?? 33} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea name="description" rows={2} defaultValue={row?.description ?? ""} />
          </div>

          <div className="rounded-2xl border border-dashed border-black/10 p-3 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-[#6e655c]">Mark distribution</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Theory</Label>
                <Input type="number" value={theory} onChange={(e) => setTheory(Number(e.target.value || 0))} />
              </div>
              <div className="space-y-1.5">
                <Label>Practical</Label>
                <Input type="number" value={practical} onChange={(e) => setPractical(Number(e.target.value || 0))} />
              </div>
              <div className="space-y-1.5">
                <Label>Internal</Label>
                <Input type="number" value={internal} onChange={(e) => setInternal(Number(e.target.value || 0))} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[var(--brand-3,#fff1e6)]/40 px-3 py-2">
              <span className="text-xs text-[#6e655c]">Total marks (auto)</span>
              <span className="font-display text-xl font-semibold tabular-nums">{computedTotal}</span>
            </div>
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
