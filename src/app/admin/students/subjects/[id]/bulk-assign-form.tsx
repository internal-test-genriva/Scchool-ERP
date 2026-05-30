"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { bulkAssignSubjectAction } from "../actions";

type StudentBrief = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
  photoUrl: string | null;
};

export function BulkAssignForm({
  subjectId,
  subjectName,
  allStudents,
  alreadyAssigned,
}: {
  subjectId: string;
  subjectName: string;
  allStudents: StudentBrief[];
  alreadyAssigned: Set<string>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const ql = q.toLowerCase();
    return allStudents
      .filter((s) => !alreadyAssigned.has(s.id))
      .filter((s) =>
        !ql
          ? true
          : s.firstName.toLowerCase().includes(ql) ||
            s.lastName.toLowerCase().includes(ql) ||
            s.admissionNo.toLowerCase().includes(ql),
      )
      .slice(0, 200);
  }, [allStudents, q, alreadyAssigned]);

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
      toast.error("Select at least one student");
      return;
    }
    const fd = new FormData();
    fd.set("subjectId", subjectId);
    fd.set("studentIds", JSON.stringify([...selected]));
    startTransition(async () => {
      const r = await bulkAssignSubjectAction(fd);
      if (r.ok) {
        toast.success(`Added ${r.added ?? selected.size} student${selected.size === 1 ? "" : "s"}`);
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
      <SheetTrigger asChild>
        <Button>
          <PlusIcon className="size-4" /> Bulk assign
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Assign students to {subjectName}</SheetTitle>
          <SheetDescription>Select multiple students. Already-assigned students are hidden.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 p-4">
          <Input
            placeholder="Search by name or admission no"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length} of {allStudents.length - alreadyAssigned.size} eligible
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
                  <p className="text-[11px] text-muted-foreground">{s.admissionNo}</p>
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
          <Button onClick={submit} disabled={pending}>
            {pending ? "Adding…" : `Add ${selected.size || ""}`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
