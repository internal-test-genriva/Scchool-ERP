"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { saveCalendarAction } from "./actions";

const WEEKDAYS = [
  { key: "SUN", label: "Sun" },
  { key: "MON", label: "Mon" },
  { key: "TUE", label: "Tue" },
  { key: "WED", label: "Wed" },
  { key: "THU", label: "Thu" },
  { key: "FRI", label: "Fri" },
  { key: "SAT", label: "Sat" },
];

export function CalendarForm({
  year,
  initialOffs,
  initialTotalDays,
}: {
  year: number;
  initialOffs: string[];
  initialTotalDays: number | null;
}) {
  const [pending, startTransition] = useTransition();
  const [offs, setOffs] = useState<Set<string>>(new Set(initialOffs));

  function toggle(key: string) {
    setOffs((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleSubmit(formData: FormData) {
    formData.set("year", String(year));
    for (const w of WEEKDAYS) {
      formData.set(`off.${w.key}`, offs.has(w.key) ? "true" : "false");
    }
    startTransition(async () => {
      const r = await saveCalendarAction(formData);
      if (r.ok) toast.success("Calendar saved");
      else toast.error(r.error);
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex items-baseline justify-between">
        <div>
          <h3 className="text-sm font-semibold">Weekly schedule · {year}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Tick the days that are weekly offs (typically Sun, or Sat + Sun).
          </p>
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {WEEKDAYS.map((w) => (
          <label
            key={w.key}
            className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-muted/20 px-3 py-2 text-sm"
          >
            <Checkbox
              checked={offs.has(w.key)}
              onCheckedChange={() => toggle(w.key)}
            />
            {w.label}
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="totalWorkingDays">Override total working days (optional)</Label>
          <Input
            id="totalWorkingDays"
            name="totalWorkingDays"
            type="number"
            min={0}
            max={366}
            defaultValue={initialTotalDays ?? ""}
            placeholder="auto"
          />
          <p className="text-xs text-muted-foreground">
            Leave blank to auto-compute per month from weekly offs + holidays.
          </p>
        </div>
      </div>
    </form>
  );
}
