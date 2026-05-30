"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlusIcon, Loader2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/format";

type Kind = "photo" | "logo";

export function PhotoUpload({
  name,
  initialUrl,
  fallbackText = "?",
  kind = "photo",
  label,
}: {
  /** Hidden input name — the resulting URL goes here so it submits with the form. */
  name: string;
  initialUrl?: string | null;
  fallbackText?: string;
  kind?: Kind;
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
    e.target.value = ""; // allow re-picking the same file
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

  return (
    <div className="space-y-2">
      {label ? (
        <p className="text-sm font-medium">{label}</p>
      ) : null}
      <input type="hidden" name={name} value={url} />
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onFile}
      />

      <div className="flex items-center gap-3">
        <Avatar className="size-16">
          {url ? <AvatarImage src={url} alt="" /> : null}
          <AvatarFallback className="text-sm">
            {fallbackText ? initials(fallbackText) : "?"}
          </AvatarFallback>
        </Avatar>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={pick}
            >
              {pending ? (
                <Loader2Icon className="size-3.5 animate-spin" />
              ) : (
                <ImagePlusIcon className="size-3.5" />
              )}
              {url ? "Replace" : "Upload"}
            </Button>
            {url ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clear}
                disabled={pending}
              >
                <XIcon className="size-3.5" />
                Remove
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            JPEG / PNG / WEBP, max 5 MB. Resized to 1024px.
          </p>
        </div>
      </div>
    </div>
  );
}
