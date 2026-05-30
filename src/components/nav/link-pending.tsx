"use client";

import { useLinkStatus } from "next/link";
import { Loader2Icon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shows a small inline spinner when its parent <Link> is navigating.
 * Must be rendered as a descendant of a <Link>. The component reserves
 * space (fixed width) to avoid layout shift.
 */
export function LinkPendingDot({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "ml-auto inline-flex size-3.5 shrink-0 items-center justify-center transition-opacity",
        pending ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      <Loader2Icon className="size-3.5 animate-spin text-muted-foreground" />
    </span>
  );
}
