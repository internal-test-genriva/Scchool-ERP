"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/**
 * A small date input that navigates to the same page with `?date=` set
 * when the user picks a date. Use inside Server Components via the actions
 * slot of a PageHeader.
 */
export function DateJump({
  defaultDate,
  basePath,
  param = "date",
}: {
  defaultDate: string;
  basePath: string;
  param?: string;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  function go(value: string) {
    const params = new URLSearchParams(search.toString());
    if (value) params.set(param, value);
    else params.delete(param);
    startTransition(() => router.push(`${basePath}?${params.toString()}`));
  }

  return (
    <input
      type="date"
      defaultValue={defaultDate}
      onChange={(e) => go(e.currentTarget.value)}
      className="h-9 rounded-md border border-border bg-background px-2 text-sm"
    />
  );
}
