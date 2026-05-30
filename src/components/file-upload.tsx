"use client";

import { useRef, useState, useTransition } from "react";
import { FileIcon, Loader2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Kind = "document" | "photo" | "logo";

/**
 * Generic file picker that uploads via /api/upload and exposes the resulting
 * URL as a hidden input. Designed for documents (PDF / images).
 */
export function FileUpload({
  name,
  initialUrl,
  kind = "document",
  accept = "application/pdf,image/jpeg,image/png,image/webp",
  label,
}: {
  name: string;
  initialUrl?: string | null;
  kind?: Kind;
  accept?: string;
  label?: string;
}) {
  const [url, setUrl] = useState<string>(initialUrl ?? "");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function pick() {
    inputRef.current?.click();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("kind", kind);
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          toast.error(json.error ?? "Upload failed");
          return;
        }
        setUrl(json.url);
        toast.success("Uploaded");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Upload failed");
      }
    });
  }

  function clear() {
    setUrl("");
  }

  const fileName = url.split("/").pop() ?? "";

  return (
    <div className="space-y-2">
      {label ? <p className="text-sm font-medium">{label}</p> : null}
      <input type="hidden" name={name} value={url} />
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={onFile}
      />

      {url ? (
        <div className="flex items-center gap-3 rounded-md border border-border bg-muted/30 px-3 py-2">
          <FileIcon className="size-4 shrink-0 text-muted-foreground" />
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate text-sm hover:underline"
          >
            {fileName || url}
          </a>
          <Button type="button" variant="ghost" size="icon" onClick={clear} disabled={pending}>
            <XIcon className="size-3.5" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={pending}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/20 px-4 py-6 text-sm text-muted-foreground transition-colors hover:bg-muted/40",
            pending && "opacity-50",
          )}
        >
          {pending ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <UploadCloudIcon className="size-4" />
              Click to upload PDF or image
            </>
          )}
        </button>
      )}

      <p className="text-xs text-muted-foreground">
        PDF / JPEG / PNG / WEBP, max 20 MB.
      </p>
    </div>
  );
}
