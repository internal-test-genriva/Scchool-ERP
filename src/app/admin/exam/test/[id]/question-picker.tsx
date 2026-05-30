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
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { addQuestionsAction } from "../actions";

type AvailableQ = {
  id: string;
  text: string;
  type: string;
  difficulty: string;
  marks: number;
  chapter: string | null;
};

const DIFFICULTY_CLR: Record<string, string> = {
  EASY: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  MEDIUM: "bg-amber-50 text-amber-700 ring-amber-200",
  HARD: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function QuestionPicker({
  testId, availableQuestions, trigger,
}: { testId: string; availableQuestions: AvailableQ[]; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const ql = q.toLowerCase();
    return availableQuestions
      .filter((x) =>
        !ql
          ? true
          : x.text.toLowerCase().includes(ql) ||
            (x.chapter ?? "").toLowerCase().includes(ql),
      )
      .slice(0, 300);
  }, [availableQuestions, q]);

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
      toast.error("Select at least one question");
      return;
    }
    startTransition(async () => {
      const r = await addQuestionsAction(testId, [...selected]);
      if (r.ok) {
        toast.success(`Added ${r.added ?? selected.size} question${selected.size === 1 ? "" : "s"}`);
        setOpen(false);
        setSelected(new Set());
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  const totalSelectedMarks = filtered
    .filter((x) => selected.has(x.id))
    .reduce((t, x) => t + x.marks, 0);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Pick questions from the bank</SheetTitle>
          <SheetDescription>Already-added questions are hidden. Multi-select supported.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 p-4">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search question text or chapter" />
          <p className="text-xs text-[#6e655c]">
            Showing {filtered.length} of {availableQuestions.length} eligible
          </p>
          <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-2">
            {filtered.map((x) => (
              <label
                key={x.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
                  selected.has(x.id) ? "border-brand-500 bg-[#fff4ec]" : "border-[#e6dfd3] bg-white hover:border-[#d9d2c4]",
                )}
              >
                <Checkbox checked={selected.has(x.id)} onCheckedChange={() => toggle(x.id)} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">{x.type.replace("_", " ")}</Badge>
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] ring-1", DIFFICULTY_CLR[x.difficulty])}>
                      {x.difficulty}
                    </span>
                    <Badge variant="outline" className="text-[10px]">{x.marks} mark{x.marks === 1 ? "" : "s"}</Badge>
                    {x.chapter ? <Badge variant="outline" className="text-[10px]">{x.chapter}</Badge> : null}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#3a3530]">{x.text}</p>
                </div>
              </label>
            ))}
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6e655c]">No matches</p>
            ) : null}
          </div>
        </div>
        <SheetFooter>
          <p className="mr-auto text-xs text-[#6e655c]">
            {selected.size} selected · +{totalSelectedMarks} marks
          </p>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={pending}>
            {pending ? "Adding…" : `Add ${selected.size || ""}`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
