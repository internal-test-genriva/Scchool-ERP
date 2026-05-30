"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  CheckCircleIcon, AlertCircleIcon, AlertTriangleIcon, FileTextIcon, KeyRoundIcon, DownloadIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  previewStaffImportAction,
  commitStaffImportAction,
  type PreviewRow,
} from "./actions";

export function ImportClient() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [csvText, setCsvText] = useState<string>("");
  const [filename, setFilename] = useState<string>("");
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [committed, setCommitted] = useState<{
    created: number;
    skipped: { row: number; reason: string }[];
    credentials: { employeeNo: string; email: string; tempPassword: string }[];
  } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    const text = await file.text();
    setCsvText(text);
    setPreview(null);
    setCommitted(null);
    runPreview(text);
  }

  function runPreview(text: string) {
    startTransition(async () => {
      const r = await previewStaffImportAction(text);
      if (r.ok) {
        setPreview(r.rows);
        setHeaders(r.headers);
      } else {
        toast.error(r.error);
      }
    });
  }

  function commit() {
    if (!csvText) return;
    startTransition(async () => {
      const r = await commitStaffImportAction(csvText);
      if (r.ok) {
        setCommitted({ created: r.created, skipped: r.skipped, credentials: r.credentials });
        toast.success(
          `Imported ${r.created} staff, skipped ${r.skipped.length}`,
        );
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  function downloadCredentials() {
    if (!committed?.credentials.length) return;
    const csv = [
      "employeeNo,email,tempPassword",
      ...committed.credentials.map(
        (c) => `${csvEscape(c.employeeNo)},${csvEscape(c.email)},${csvEscape(c.tempPassword)}`,
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `staff-credentials-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const validCount = preview?.filter((r) => r.errors.length === 0).length ?? 0;
  const errCount = preview?.filter((r) => r.errors.length > 0).length ?? 0;
  const warnCount = preview?.filter((r) => r.warnings.length > 0).length ?? 0;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border-2 border-dashed border-border p-6">
        <input
          id="csv-input"
          type="file"
          accept=".csv,text/csv"
          onChange={onFile}
          className="hidden"
        />
        <label htmlFor="csv-input" className="flex cursor-pointer flex-col items-center gap-2 text-center">
          <FileTextIcon className="size-10 text-muted-foreground" />
          <p className="text-sm font-medium">{filename || "Drop or click to upload CSV"}</p>
          <p className="text-xs text-muted-foreground">UTF-8 CSV, first row = headers</p>
        </label>
      </div>

      {preview ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
            <Badge variant="default" className="gap-1">
              <CheckCircleIcon className="size-3.5" /> {validCount} valid
            </Badge>
            {errCount > 0 ? (
              <Badge variant="destructive" className="gap-1">
                <AlertCircleIcon className="size-3.5" /> {errCount} errors
              </Badge>
            ) : null}
            {warnCount > 0 ? (
              <Badge variant="outline" className="gap-1 border-amber-300 text-amber-700">
                <AlertTriangleIcon className="size-3.5" /> {warnCount} warnings
              </Badge>
            ) : null}
            <p className="ml-auto text-xs text-muted-foreground">
              {preview.length} total rows · {headers.length} columns
            </p>
            <Button disabled={pending || validCount === 0} onClick={commit}>
              {pending ? "Importing…" : `Commit ${validCount} valid rows`}
            </Button>
          </div>

          {committed ? (
            <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <p>
                ✅ Imported <strong>{committed.created}</strong> staff.
              </p>
              {committed.credentials.length > 0 ? (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs">
                    <KeyRoundIcon className="size-3.5" />
                    Temporary passwords were generated. They are shown once — download
                    now and distribute via your usual channel. New staff are required
                    to change their password on first login.
                  </p>
                  <Button size="sm" variant="outline" onClick={downloadCredentials}>
                    <DownloadIcon className="size-4" />
                    Download credentials CSV ({committed.credentials.length})
                  </Button>
                </div>
              ) : null}
              {committed.skipped.length > 0 ? (
                <details className="text-xs">
                  <summary className="cursor-pointer">
                    {committed.skipped.length} skipped rows
                  </summary>
                  <ul className="mt-2 list-disc space-y-0.5 pl-5">
                    {committed.skipped.map((s, i) => (
                      <li key={i}>Row {s.row}: {s.reason}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          ) : null}

          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>#</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Issues</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.slice(0, 200).map((r) => (
                  <TableRow key={r.rowNumber}>
                    <TableCell className="tabular-nums text-xs">{r.rowNumber}</TableCell>
                    <TableCell>
                      {r.errors.length > 0 ? (
                        <Badge variant="destructive" className="text-[10px]">Error</Badge>
                      ) : r.warnings.length > 0 ? (
                        <Badge variant="outline" className="border-amber-300 text-amber-700 text-[10px]">Warn</Badge>
                      ) : (
                        <Badge className="text-[10px]">OK</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.raw.firstName} {r.raw.lastName}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.raw.designation || "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.raw.email || "—"}</TableCell>
                    <TableCell className="text-xs">
                      {r.raw.departmentName || "—"}
                      {r.resolvedDepartmentId ? <span className="ml-1 text-emerald-600">✓</span> : null}
                    </TableCell>
                    <TableCell className="text-xs">
                      {r.errors.length > 0 ? (
                        <ul className="text-rose-600">
                          {r.errors.slice(0, 3).map((e, i) => <li key={i}>· {e}</li>)}
                        </ul>
                      ) : r.warnings.length > 0 ? (
                        <ul className="text-amber-700">
                          {r.warnings.slice(0, 3).map((w, i) => <li key={i}>· {w}</li>)}
                        </ul>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {preview.length > 200 ? (
              <p className="border-t border-border p-2 text-center text-xs text-muted-foreground">
                Showing first 200 of {preview.length} rows
              </p>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

function csvEscape(v: string) {
  if (v.includes(",") || v.includes('"') || v.includes("\n")) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}
