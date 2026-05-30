"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DatePicker({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  function onChange(v: string) {
    const params = new URLSearchParams(search.toString());
    if (v) params.set("date", v);
    else params.delete("date");
    startTransition(() => router.push(`/admin/staff/attendance?${params.toString()}`));
  }

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="date" className="text-sm">Date</Label>
      <Input
        id="date"
        type="date"
        defaultValue={defaultDate}
        onChange={(e) => onChange(e.target.value)}
        className="w-44"
      />
    </div>
  );
}
