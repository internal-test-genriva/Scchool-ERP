"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { saveSettingAction } from "./actions";

type State = {
  showRanking: boolean;
  rankingScope: "SECTION" | "CLASS" | "SCHOOL";
  showAttendance: boolean;
  showRemarks: boolean;
  showSignature: boolean;
  defaultConfigId: string;
  resultPublishLocked: boolean;
  parentCanDownload: boolean;
  studentCanDownload: boolean;
  schoolLogoOnReport: boolean;
  notes: string;
};

const NONE = "__none__";

export function SettingForm({
  initial, configs,
}: {
  initial: State;
  configs: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [s, setS] = useState<State>(initial);

  function toggle<K extends keyof State>(k: K, v: State[K]) {
    setS((p) => ({ ...p, [k]: v }));
  }

  function save() {
    startTransition(async () => {
      const r = await saveSettingAction({
        ...s,
        defaultConfigId: s.defaultConfigId === NONE ? null : s.defaultConfigId || null,
        notes: s.notes || null,
      });
      if (r.ok) { toast.success("Settings saved"); router.refresh(); }
      else toast.error(r.error);
    });
  }

  const row = (label: string, hint: string, k: keyof State) => (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-[#6e655c]">{hint}</p>
      </div>
      <Switch checked={Boolean(s[k])} onCheckedChange={(v) => toggle(k, v as never)} />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {row("Show ranking", "Print rank on report card", "showRanking")}
        {row("Show attendance", "Include attendance % on report", "showAttendance")}
        {row("Show remarks", "Include teacher remarks on report", "showRemarks")}
        {row("Show signature line", "Print signature placeholder", "showSignature")}
        {row("Lock publish", "Prevent re-publishing once published", "resultPublishLocked")}
        {row("School logo on report", "Print logo at the top", "schoolLogoOnReport")}
        {row("Parent can download PDF", "Allow parent portal download", "parentCanDownload")}
        {row("Student can download PDF", "Allow student portal download", "studentCanDownload")}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5 rounded-2xl border border-black/5 bg-white p-3">
          <Label>Ranking scope</Label>
          <Select value={s.rankingScope} onValueChange={(v) => toggle("rankingScope", (v ?? "SECTION") as State["rankingScope"])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="SECTION">Section-wise</SelectItem>
              <SelectItem value="CLASS">Class-wise</SelectItem>
              <SelectItem value="SCHOOL">School-wide</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 rounded-2xl border border-black/5 bg-white p-3">
          <Label>Default grade configuration</Label>
          <Select value={s.defaultConfigId || NONE} onValueChange={(v) => toggle("defaultConfigId", v ?? NONE)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>—</SelectItem>
              {configs.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5 rounded-2xl border border-black/5 bg-white p-3">
        <Label>Internal notes</Label>
        <Textarea value={s.notes} onChange={(e) => toggle("notes", e.target.value)} rows={3} placeholder="Internal-only notes about result policy." />
      </div>

      <div className="flex justify-end">
        <Button onClick={save} disabled={pending}>
          <SaveIcon className="size-4" />{pending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </div>
  );
}
