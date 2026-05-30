"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SectionOption = { id: string; label: string };

export function AttendanceFilters({
  sections,
  defaultSectionId,
  defaultFrom,
  defaultTo,
}: {
  sections: SectionOption[];
  defaultSectionId: string;
  defaultFrom: string;
  defaultTo: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  function update(next: Partial<{ sectionId: string; from: string; to: string }>) {
    const params = new URLSearchParams(search.toString());
    if (next.sectionId) params.set("sectionId", next.sectionId);
    if (next.from) params.set("from", next.from);
    if (next.to) params.set("to", next.to);
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:grid sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Section
          </Label>
          <Select
            value={defaultSectionId}
            onValueChange={(v) => v && update({ sectionId: v })}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {sections.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            From
          </Label>
          <Input
            type="date"
            defaultValue={defaultFrom}
            onChange={(e) => update({ from: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            To
          </Label>
          <Input
            type="date"
            defaultValue={defaultTo}
            onChange={(e) => update({ to: e.target.value })}
          />
        </div>
      </CardContent>
    </Card>
  );
}
