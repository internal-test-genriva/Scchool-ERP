"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { initials } from "@/lib/format";
import { assignRollNumbersAction } from "../bulk-actions";

type Row = {
  enrolmentId: string;
  studentId: string;
  name: string;
  admissionNo: string;
  photoUrl: string | null;
  rollNo: string | null;
  dob: string | null;
};

export function RollNumberAssigner({
  sectionId, rows,
}: { sectionId: string; rows: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [mode, setMode] = useState<"ALPHA" | "DOB" | "ADMISSION" | "MANUAL">("ALPHA");
  const [prefix, setPrefix] = useState("");
  const [startFrom, setStartFrom] = useState(1);

  // Manual override map
  const [manual, setManual] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.studentId, r.rollNo ?? ""])),
  );

  const preview = useMemo(() => {
    if (mode === "MANUAL") {
      return rows.map((r) => ({ ...r, projected: manual[r.studentId] ?? "" }));
    }
    let sorted = [...rows];
    if (mode === "ALPHA") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (mode === "DOB") sorted.sort((a, b) => {
      const ad = a.dob ? new Date(a.dob).getTime() : 0;
      const bd = b.dob ? new Date(b.dob).getTime() : 0;
      return ad - bd;
    });
    else if (mode === "ADMISSION") sorted.sort((a, b) => a.admissionNo.localeCompare(b.admissionNo));
    let n = startFrom;
    return sorted.map((r) => ({ ...r, projected: `${prefix}${n++}` }));
  }, [mode, rows, prefix, startFrom, manual]);

  function apply() {
    const fd = new FormData();
    fd.set("sectionId", sectionId);
    fd.set("mode", mode);
    if (mode === "MANUAL") {
      const list = preview
        .filter((r) => r.projected.trim())
        .map((r) => ({ studentId: r.studentId, rollNo: r.projected.trim() }));
      fd.set("manual", JSON.stringify(list));
    } else {
      fd.set("prefix", prefix);
      fd.set("startFrom", String(startFrom));
    }
    startTransition(async () => {
      const r = await assignRollNumbersAction(fd);
      if (r.ok) {
        toast.success(`Updated ${r.updated} roll number${r.updated === 1 ? "" : "s"}`);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4">
        <div className="space-y-1.5">
          <Label>Order by</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALPHA">Alphabetical (name)</SelectItem>
              <SelectItem value="DOB">Date of birth</SelectItem>
              <SelectItem value="ADMISSION">Admission number</SelectItem>
              <SelectItem value="MANUAL">Manual override</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {mode !== "MANUAL" ? (
          <>
            <div className="space-y-1.5">
              <Label>Prefix</Label>
              <Input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="w-24" placeholder="e.g. 5A-" />
            </div>
            <div className="space-y-1.5">
              <Label>Start from</Label>
              <Input
                type="number"
                value={startFrom}
                onChange={(e) => setStartFrom(Math.max(1, Number(e.target.value) || 1))}
                className="w-24"
              />
            </div>
          </>
        ) : null}
        <Button onClick={apply} disabled={pending} className="ml-auto">
          {pending ? "Applying…" : "Apply roll numbers"}
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Student</TableHead>
              <TableHead>Current</TableHead>
              <TableHead>New</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.map((r) => (
              <TableRow key={r.studentId}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="size-7">
                      {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={r.name} /> : null}
                      <AvatarFallback className="text-[10px]">{initials(r.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{r.name}</p>
                      <p className="text-xs text-muted-foreground">{r.admissionNo}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">{r.rollNo ?? "—"}</TableCell>
                <TableCell>
                  {mode === "MANUAL" ? (
                    <Input
                      value={manual[r.studentId] ?? ""}
                      onChange={(e) => setManual((p) => ({ ...p, [r.studentId]: e.target.value }))}
                      className="h-8 w-24"
                    />
                  ) : (
                    <span className="font-mono font-medium">{r.projected}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
