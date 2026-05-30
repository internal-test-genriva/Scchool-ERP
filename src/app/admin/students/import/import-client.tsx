"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CheckCircleIcon, AlertCircleIcon, AlertTriangleIcon, FileTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { previewImportAction, commitImportAction, type PreviewRow } from "./actions";

export function ImportClient() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [csvText, setCsvText] = useState<string>("");
  const [filename, setFilename] = useState<string>("");
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [committed, setCommitted] = useState<{ created: number; skipped: { row: number; reason: string }[] } | null>(null);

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
      const r = await previewImportAction(text);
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
      const r = await commitImportAction(csvText);
      if (r.ok) {
        setCommitted({ created: r.created, skipped: r.skipped });
        toast.success(`Imported ${r.created} student${r.created === 1 ? "" : "s"}, skipped ${r.skipped.length}`);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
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
            <Button
              disabled={pending || validCount === 0}
              onClick={commit}
            >
              {pending ? "Importing…" : `Commit ${validCount} valid rows`}
            </Button>
          </div>

          {committed ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              ✅ Imported <strong>{committed.created}</strong> students.
              {committed.skipped.length > 0 ? (
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer">{committed.skipped.length} skipped rows</summary>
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
                  <TableHead>Email</TableHead>
                  <TableHead>Class / Section</TableHead>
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
                    <TableCell className="text-xs text-muted-foreground">{r.raw.email || "—"}</TableCell>
                    <TableCell className="text-xs">
                      {r.raw.className || "—"}{r.raw.sectionName ? ` · ${r.raw.sectionName}` : ""}
                      {r.resolvedSectionId ? <span className="ml-1 text-emerald-600">✓</span> : null}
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
