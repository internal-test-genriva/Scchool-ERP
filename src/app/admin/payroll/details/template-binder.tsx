"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { setStaffTemplateAction } from "./actions";

const NONE = "__none__";

export function TemplateBinder({
  staffId, currentTemplateId, templates,
}: {
  staffId: string;
  currentTemplateId: string | null;
  templates: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(value: string) {
    const v = value === NONE ? null : value;
    startTransition(async () => {
      const r = await setStaffTemplateAction(staffId, v);
      if (r.ok) {
        toast.success(v ? "Template applied" : "Template removed");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Select value={currentTemplateId ?? NONE} onValueChange={(v) => change(v ?? NONE)} disabled={pending}>
      <SelectTrigger className="w-56">
        <SelectValue placeholder="Salary template" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No template</SelectItem>
        {templates.map((t) => (
          <SelectItem key={t.id} value={t.id}>{t.name} · {t.code}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
