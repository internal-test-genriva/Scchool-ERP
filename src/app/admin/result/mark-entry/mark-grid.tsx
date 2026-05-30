"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { SaveIcon, RefreshCwIcon, CheckIcon, MinusCircleIcon, AlertCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { saveMarksAction } from "./actions";

type Student = { id: string; admissionNo: string; rollNo: string | null; firstName: string; lastName: string };
type ExistingMark = { studentId: string; marksObtained: number | null; status: string; remark: string | null };

type Row = {
  studentId: string;
  marks: string;
  status: "PRESENT" | "ABSENT" | "EXEMPTED";
  remark: string;
};

export function MarkGrid({
  activityId, totalMarks, passMarks, students, existing,
}: {
  activityId: string;
  totalMarks: number;
  passMarks: number;
  students: Student[];
  existing: ExistingMark[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const existingMap = useMemo(
    () => new Map(existing.map((e) => [e.studentId, e])),
    [existing],
  );

  const [rows, setRows] = useState<Row[]>(() =>
    students.map((s) => {
      const e = existingMap.get(s.id);
      return {
        studentId: s.id,
        marks: e?.marksObtained != null ? String(e.marksObtained) : "",
        status: (e?.status as Row["status"]) ?? "PRESENT",
        remark: e?.remark ?? "",
      };
    }),
  );

  function update(idx: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function setAllPresent() {
    setRows((prev) => prev.map((r) => ({ ...r, status: "PRESENT" })));
  }

  function clearAll() {
    setRows((prev) => prev.map((r) => ({ ...r, marks: "", remark: "" })));
  }

  function save() {
    const payload = rows.map((r) => ({
      studentId: r.studentId,
      marksObtained: r.marks === "" ? null : Number(r.marks),
      status: r.status,
      remark: r.remark.trim() || null,
    }));
    const bad = payload.find((p) =>
      p.status === "PRESENT" && p.marksObtained != null && (p.marksObtained < 0 || p.marksObtained > totalMarks),
    );
    if (bad) { toast.error(`Marks must be 0 to ${totalMarks}`); return; }
    startTransition(async () => {
      const r = await saveMarksAction(activityId, payload);
      if (r.ok) { toast.success(`Saved ${r.saved} entries`); router.refresh(); }
      else toast.error(r.error);
    });
  }

  const filledCount = rows.filter((r) => r.marks !== "" || r.status !== "PRESENT").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-black/5 bg-white p-3">
        <Badge variant="outline">{filledCount} / {rows.length} filled</Badge>
        <Badge variant="outline" className="font-mono">Out of {totalMarks} · Pass {passMarks}</Badge>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={setAllPresent}><CheckIcon className="size-4" />Set all present</Button>
          <Button variant="outline" size="sm" onClick={clearAll}><RefreshCwIcon className="size-4" />Clear marks</Button>
          <Button size="sm" onClick={save} disabled={pending}>
            <SaveIcon className="size-4" />{pending ? "Saving…" : "Save all"}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-black/[.03] text-left text-xs uppercase tracking-wide text-[#6e655c]">
            <tr>
              <th className="px-3 py-2 w-12">#</th>
              <th className="px-3 py-2">Student</th>
              <th className="px-3 py-2 w-28">Roll</th>
              <th className="px-3 py-2 w-32">Status</th>
              <th className="px-3 py-2 w-28 text-right">Marks</th>
              <th className="px-3 py-2 w-20 text-right">%</th>
              <th className="px-3 py-2 w-24">Result</th>
              <th className="px-3 py-2">Remark</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s, i) => {
              const r = rows[i];
              const n = r.marks === "" ? null : Number(r.marks);
              const pct = n != null ? (n / Math.max(1, totalMarks)) * 100 : null;
              const passed = r.status === "PRESENT" && n != null && n >= passMarks;
              return (
                <tr key={s.id} className="border-t border-black/[.04] hover:bg-[var(--brand-3,#fff1e6)]/30">
                  <td className="px-3 py-2 text-xs text-[#6e655c]">{i + 1}</td>
                  <td className="px-3 py-2 font-medium">
                    {s.firstName} {s.lastName}
                    <div className="text-[11px] text-[#6e655c]">{s.admissionNo}</div>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{s.rollNo ?? "—"}</td>
                  <td className="px-3 py-2">
                    <select
                      value={r.status}
                      onChange={(e) => update(i, { status: e.target.value as Row["status"] })}
                      className="w-full rounded-md border border-black/10 bg-white px-2 py-1 text-xs"
                    >
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                      <option value="EXEMPTED">Exempted</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      step="0.5"
                      min={0}
                      max={totalMarks}
                      disabled={r.status !== "PRESENT"}
                      value={r.marks}
                      onChange={(e) => update(i, { marks: e.target.value })}
                      className="h-8 text-right text-sm tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-right text-xs tabular-nums">
                    {pct != null ? `${pct.toFixed(1)}%` : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {r.status === "ABSENT" ? (
                      <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
                        <MinusCircleIcon className="size-3" />Abs
                      </Badge>
                    ) : r.status === "EXEMPTED" ? (
                      <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600">Exempt</Badge>
                    ) : n == null ? (
                      <span className="text-xs text-[#6e655c]">—</span>
                    ) : passed ? (
                      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                        <CheckIcon className="size-3" />Pass
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
                        <AlertCircleIcon className="size-3" />Fail
                      </Badge>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={r.remark}
                      onChange={(e) => update(i, { remark: e.target.value })}
                      className="h-8 text-xs"
                      placeholder="Optional"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
