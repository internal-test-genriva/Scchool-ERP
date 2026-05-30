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

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function PeriodPicker({
  year,
  month,
}: {
  year: number;
  month: number;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  function update(next: { year?: number; month?: number }) {
    const params = new URLSearchParams(search.toString());
    params.set("year", String(next.year ?? year));
    params.set("month", String(next.month ?? month));
    startTransition(() => router.push(`/admin/staff/payroll?${params.toString()}`));
  }

  const yearOptions = Array.from({ length: 6 }, (_, i) => year - 2 + i);

  return (
    <div className="flex items-end gap-2">
      <div>
        <Label className="text-xs text-muted-foreground">Year</Label>
        <Select value={String(year)} onValueChange={(v) => v && update({ year: Number(v) })}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            {yearOptions.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Month</Label>
        <Select value={String(month)} onValueChange={(v) => v && update({ month: Number(v) })}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MONTHS.map((label, i) => (
              <SelectItem key={i} value={String(i + 1)}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
