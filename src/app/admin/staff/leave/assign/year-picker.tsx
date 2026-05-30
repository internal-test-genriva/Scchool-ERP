"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export function YearPicker({
  year,
  basePath,
}: {
  year: number;
  basePath: string;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  const options = Array.from({ length: 6 }, (_, i) => year - 2 + i);

  function update(next: string) {
    const params = new URLSearchParams(search.toString());
    params.set("year", next);
    startTransition(() => router.push(`${basePath}?${params.toString()}`));
  }

  return (
    <div className="flex items-end gap-2">
      <div>
        <Label className="text-xs text-muted-foreground">Year</Label>
        <Select value={String(year)} onValueChange={(v) => v && update(v)}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            {options.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
