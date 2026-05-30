"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function MonthJump({
  year, month, basePath,
}: {
  year: number;
  month: number; // 1-12
  basePath: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  function go(y: number, m: number) {
    const params = new URLSearchParams(sp);
    params.set("year", String(y));
    params.set("month", String(m));
    router.push(`${basePath}?${params.toString()}`);
  }

  function shift(by: number) {
    const total = year * 12 + (month - 1) + by;
    go(Math.floor(total / 12), (total % 12) + 1);
  }

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-black/5 bg-white px-2 py-1.5">
      <Button variant="ghost" size="icon" className="size-7" onClick={() => shift(-1)}>
        <ChevronLeftIcon className="size-4" />
      </Button>
      <div className="min-w-[8rem] text-center text-sm font-semibold tabular-nums">
        {months[month - 1]} {year}
      </div>
      <Button variant="ghost" size="icon" className="size-7" onClick={() => shift(1)}>
        <ChevronRightIcon className="size-4" />
      </Button>
      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => {
        const t = new Date();
        go(t.getFullYear(), t.getMonth() + 1);
      }}>Today</Button>
    </div>
  );
}
