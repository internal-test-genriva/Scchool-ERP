"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export function ActivityPicker({ activities, value }: {
  activities: { id: string; name: string; date: string }[];
  value?: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  function onChange(v: string | null) {
    const params = new URLSearchParams(sp);
    if (v) params.set("activityId", v); else params.delete("activityId");
    router.push(`/admin/result/mark-entry?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-3">
      <Label className="text-xs uppercase tracking-wide text-[#6e655c]">Activity</Label>
      <div className="flex-1 max-w-md">
        <Select value={value ?? ""} onValueChange={onChange}>
          <SelectTrigger><SelectValue placeholder="Pick an exam activity" /></SelectTrigger>
          <SelectContent>
            {activities.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.name} · {a.date}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
