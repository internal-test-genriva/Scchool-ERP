"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { UploadCloudIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { bulkUploadAction } from "../mark-entry/actions";

type Activity = { id: string; name: string; totalMarks: number; date: string };

type ParsedRow = { admissionNo: string; marks: number };

export function UploadCsvForm({ activities }: { activities: Activity[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [activityId, setActivityId] = useState("");
  const [parsed, setParsed] = useState<ParsedRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const hdr = lines.shift()?.split(",").map((c) => c.trim().toLowerCase()) ?? [];
      const idxAdm = hdr.indexOf("admissionno");
      const idxMarks = hdr.indexOf("marks");
      if (idxAdm < 0 || idxMarks < 0) {
        toast.error("CSV must have admissionNo and marks columns");
        return;
      }
      const rows: ParsedRow[] = [];
      const errs: string[] = [];
      lines.forEach((line, i) => {
        const cols = line.split(",").map((c) => c.trim());
        const adm = cols[idxAdm];
        const m = Number(cols[idxMarks]);
        if (!adm) { errs.push(`Row ${i + 2}: missing admissionNo`); return; }
        if (Number.isNaN(m)) { errs.push(`Row ${i + 2}: marks not a number`); return; }
        rows.push({ admissionNo: adm, marks: m });
      });
      setParsed(rows);
      setErrors(errs);
      toast.success(`Parsed ${rows.length} rows · ${errs.length} skipped`);
    };
    reader.readAsText(file);
  }

  function submit() {
    if (!activityId) { toast.error("Pick an activity"); return; }
    if (!parsed.length) { toast.error("Upload a CSV first"); return; }
    startTransition(async () => {
      const r = await bulkUploadAction(activityId, parsed);
      if (r.ok) {
        toast.success(`Saved ${r.saved} entries · ${r.skipped} skipped`);
        setParsed([]);
        router.refresh();
      } else toast.error(r.error);
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Exam activity</Label>
        <Select value={activityId} onValueChange={(v) => setActivityId(v ?? "")}>
          <SelectTrigger><SelectValue placeholder="Pick an activity" /></SelectTrigger>
          <SelectContent>
            {activities.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name} · {a.date} · /{a.totalMarks}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-2xl border-2 border-dashed border-black/10 p-6 text-center">
        <UploadCloudIcon className="mx-auto size-8 text-[#6e655c]" />
        <p className="mt-2 text-sm font-medium">Drop your CSV here or click to select</p>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="mt-3 block w-full cursor-pointer rounded-md border border-black/10 bg-white px-3 py-1.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[var(--brand-3,#fff1e6)] file:px-3 file:py-1 file:text-xs file:font-medium"
        />
      </div>

      {parsed.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge>{parsed.length} valid rows</Badge>
            {errors.length > 0 ? <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">{errors.length} errors</Badge> : null}
          </div>
          <div className="max-h-48 overflow-y-auto rounded-lg border border-black/5 bg-white">
            <table className="w-full text-xs">
              <thead className="bg-black/[.03] text-left">
                <tr><th className="px-2 py-1">Admission</th><th className="px-2 py-1 text-right">Marks</th></tr>
              </thead>
              <tbody>
                {parsed.slice(0, 20).map((r, i) => (
                  <tr key={i} className="border-t border-black/[.04]">
                    <td className="px-2 py-1 font-mono">{r.admissionNo}</td>
                    <td className="px-2 py-1 text-right font-mono">{r.marks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsed.length > 20 ? <p className="p-2 text-center text-xs text-[#6e655c]">… and {parsed.length - 20} more</p> : null}
          </div>
          {errors.length > 0 ? (
            <ul className="max-h-32 overflow-y-auto rounded-lg border border-rose-100 bg-rose-50 p-2 text-xs text-rose-700">
              {errors.slice(0, 5).map((e, i) => <li key={i}>· {e}</li>)}
              {errors.length > 5 ? <li>… +{errors.length - 5} more</li> : null}
            </ul>
          ) : null}
        </div>
      ) : null}

      <Button onClick={submit} disabled={pending || !parsed.length || !activityId}>
        {pending ? "Importing…" : `Import ${parsed.length} rows`}
      </Button>
    </div>
  );
}
