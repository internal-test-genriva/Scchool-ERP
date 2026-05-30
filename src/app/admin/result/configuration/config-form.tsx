"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { saveConfigAction } from "./actions";
import { reportTemplates, defaultGrades } from "@/server/result-config/service";

const NONE = "__none__";

type Grade = { grade: string; minPercent: number; maxPercent: number; gpa: number; remarks: string };

export type ConfigFormValues = {
  id?: string;
  name?: string;
  classId?: string | null;
  academicYearId?: string | null;
  gradesJson?: string;
  passingPercent?: number;
  showInternal?: boolean;
  showRank?: boolean;
  showGPA?: boolean;
  reportTemplate?: string;
};

export function ConfigForm({
  row, classes, years, trigger,
}: {
  row?: ConfigFormValues;
  classes: { id: string; name: string }[];
  years: { id: string; name: string }[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(row?.name ?? "");
  const [classId, setClassId] = useState(row?.classId ?? NONE);
  const [yearId, setYearId] = useState(row?.academicYearId ?? NONE);
  const [passing, setPassing] = useState(row?.passingPercent ?? 33);
  const [showInternal, setShowInternal] = useState(row?.showInternal ?? true);
  const [showRank, setShowRank] = useState(row?.showRank ?? true);
  const [showGPA, setShowGPA] = useState(row?.showGPA ?? false);
  const [tpl, setTpl] = useState(row?.reportTemplate ?? "STANDARD");
  const [grades, setGrades] = useState<Grade[]>(() => {
    try { return row?.gradesJson ? JSON.parse(row.gradesJson) : defaultGrades(); }
    catch { return defaultGrades(); }
  });
  const mode = row?.id ? "edit" : "create";

  function updateGrade(i: number, patch: Partial<Grade>) {
    setGrades((p) => p.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  }
  function addGrade() {
    setGrades((p) => [...p, { grade: "", minPercent: 0, maxPercent: 100, gpa: 0, remarks: "" }]);
  }
  function removeGrade(i: number) {
    setGrades((p) => p.filter((_, idx) => idx !== i));
  }

  function submit() {
    if (!name.trim()) { toast.error("Pick a name"); return; }
    startTransition(async () => {
      const r = await saveConfigAction(row?.id ?? null, {
        name,
        classId: classId === NONE ? null : classId,
        academicYearId: yearId === NONE ? null : yearId,
        gradesJson: JSON.stringify(grades),
        passingPercent: passing,
        showInternal, showRank, showGPA,
        reportTemplate: tpl,
      });
      if (r.ok) { toast.success(mode === "create" ? "Created" : "Updated"); setOpen(false); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "New configuration" : "Edit configuration"}</SheetTitle>
          <SheetDescription>Grade scheme + pass rule + report template per (class, year).</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Configuration name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Class 8 — 2026-27 grading" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => setClassId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>All</SelectItem>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Year</Label>
              <Select value={yearId} onValueChange={(v) => setYearId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Passing %</Label>
              <Input type="number" value={passing} onChange={(e) => setPassing(Number(e.target.value || 0))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Report template</Label>
            <Select value={tpl} onValueChange={(v) => setTpl(v ?? "STANDARD")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {reportTemplates.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-black/5 bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">Show internal</Label>
              <Switch checked={showInternal} onCheckedChange={(v) => setShowInternal(v === true)} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">Show rank</Label>
              <Switch checked={showRank} onCheckedChange={(v) => setShowRank(v === true)} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">Show GPA</Label>
              <Switch checked={showGPA} onCheckedChange={(v) => setShowGPA(v === true)} />
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-dashed border-black/10 p-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs uppercase tracking-wide text-[#6e655c]">Grade scheme</Label>
              <Button size="sm" variant="outline" onClick={addGrade}><PlusIcon className="size-4" />Add row</Button>
            </div>
            <div className="space-y-2">
              {grades.map((g, i) => (
                <div key={i} className="grid grid-cols-12 items-center gap-2">
                  <div className="col-span-2">
                    <Input value={g.grade} onChange={(e) => updateGrade(i, { grade: e.target.value })} className="h-8 font-mono" />
                  </div>
                  <div className="col-span-2">
                    <Input type="number" value={g.minPercent} onChange={(e) => updateGrade(i, { minPercent: Number(e.target.value || 0) })} className="h-8" />
                  </div>
                  <div className="col-span-2">
                    <Input type="number" value={g.maxPercent} onChange={(e) => updateGrade(i, { maxPercent: Number(e.target.value || 0) })} className="h-8" />
                  </div>
                  <div className="col-span-2">
                    <Input type="number" step="0.1" value={g.gpa} onChange={(e) => updateGrade(i, { gpa: Number(e.target.value || 0) })} className="h-8" />
                  </div>
                  <div className="col-span-3">
                    <Input value={g.remarks} onChange={(e) => updateGrade(i, { remarks: e.target.value })} className="h-8" placeholder="Remark" />
                  </div>
                  <Button size="icon" variant="ghost" className="size-7 text-rose-600" onClick={() => removeGrade(i)}>
                    <Trash2Icon className="size-4" />
                  </Button>
                </div>
              ))}
              <div className="grid grid-cols-12 gap-2 text-[10px] font-medium uppercase tracking-wide text-[#6e655c]">
                <div className="col-span-2">Grade</div>
                <div className="col-span-2">Min %</div>
                <div className="col-span-2">Max %</div>
                <div className="col-span-2">GPA</div>
                <div className="col-span-3">Remark</div>
              </div>
            </div>
            <Badge variant="outline">{grades.length} grade rows</Badge>
          </div>
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Create" : "Save"}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
