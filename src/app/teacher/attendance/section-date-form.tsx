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

export function SectionDateForm({
  sections,
  defaultSectionId,
  defaultDate,
}: {
  sections: SectionOption[];
  defaultSectionId: string;
  defaultDate: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  function update(next: Partial<{ sectionId: string; date: string }>) {
    const params = new URLSearchParams(search.toString());
    if (next.sectionId) params.set("sectionId", next.sectionId);
    if (next.date) params.set("date", next.date);
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Section
          </Label>
          <Select
            value={defaultSectionId}
            onValueChange={(v) => v && update({ sectionId: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sections.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 space-y-1.5">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Date
          </Label>
          <Input
            type="date"
            defaultValue={defaultDate}
            onChange={(e) => update({ date: e.target.value })}
          />
        </div>
      </CardContent>
    </Card>
  );
}
