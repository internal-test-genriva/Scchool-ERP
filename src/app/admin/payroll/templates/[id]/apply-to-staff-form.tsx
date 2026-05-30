"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { applyTemplateAction } from "../actions";

type StaffOpt = { id: string; firstName: string; lastName: string; employeeNo: string; designation: string };

export function ApplyToStaffForm({
  templateId, templateName, allStaff, alreadyApplied, trigger,
}: {
  templateId: string;
  templateName: string;
  allStaff: StaffOpt[];
  alreadyApplied: Set<string>;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const ql = q.toLowerCase();
    return allStaff
      .filter((s) => alreadyApplied.has(s.id) ? false : true)
      .filter((s) =>
        !ql
          ? true
          : s.firstName.toLowerCase().includes(ql) ||
            s.lastName.toLowerCase().includes(ql) ||
            s.employeeNo.toLowerCase().includes(ql) ||
            s.designation.toLowerCase().includes(ql),
      )
      .slice(0, 300);
  }, [allStaff, q, alreadyApplied]);

  function toggle(id: string) {
    setSelected((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function submit() {
    if (selected.size === 0) {
      toast.error("Select at least one staff");
      return;
    }
    startTransition(async () => {
      const r = await applyTemplateAction(templateId, [...selected]);
      if (r.ok) {
        toast.success(`Applied to ${r.count ?? selected.size} staff`);
        setOpen(false);
        setSelected(new Set());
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
          <SheetTitle>Apply {templateName} to staff</SheetTitle>
          <SheetDescription>
            Select multiple staff. Already-applied staff are hidden. Applying overrides any existing template.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-3 p-4">
          <Input placeholder="Search by name / employee no / designation" value={q} onChange={(e) => setQ(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length} of {allStaff.length - alreadyApplied.size} eligible
          </p>
          <div className="max-h-[55vh] space-y-1 overflow-y-auto pr-2">
            {filtered.map((s) => (
              <label
                key={s.id}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-border p-2 hover:bg-accent"
              >
                <Checkbox checked={selected.has(s.id)} onCheckedChange={() => toggle(s.id)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{s.firstName} {s.lastName}</p>
                  <p className="text-[11px] text-muted-foreground">{s.employeeNo} · {s.designation}</p>
                </div>
              </label>
            ))}
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No matches</p>
            ) : null}
          </div>
        </div>
        <SheetFooter>
          <p className="mr-auto text-xs text-muted-foreground">{selected.size} selected</p>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={pending}>{pending ? "Applying…" : `Apply ${selected.size || ""}`}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
