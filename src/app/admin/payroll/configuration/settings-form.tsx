"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSettingsAction } from "./actions";

type SettingsType = {
  paymentDay: number;
  lockDay: number;
  processingDay: number;
  fiscalYearStartMonth: number;
  defaultTemplateId: string | null;
  roundingMode: string;
  roundingPaise: number;
  payslipFooter: string | null;
  bankName: string | null;
  bankAccount: string | null;
  notes: string | null;
};

const NONE = "__none__";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export function SettingsForm({
  settings, templates,
}: {
  settings: SettingsType;
  templates: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [roundingMode, setRoundingMode] = useState(settings.roundingMode);
  const [defaultTemplateId, setDefaultTemplateId] = useState(settings.defaultTemplateId ?? NONE);
  const [fiscal, setFiscal] = useState(String(settings.fiscalYearStartMonth));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("roundingMode", roundingMode);
    if (defaultTemplateId !== NONE) fd.set("defaultTemplateId", defaultTemplateId);
    else fd.delete("defaultTemplateId");
    fd.set("fiscalYearStartMonth", fiscal);

    startTransition(async () => {
      const r = await saveSettingsAction(fd);
      if (r.ok) {
        toast.success("Settings saved");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Processing day</Label>
            <Input
              name="processingDay"
              type="number"
              min={1}
              max={31}
              defaultValue={settings.processingDay}
              required
            />
            <p className="text-[11px] text-muted-foreground">
              Day of the month payroll is generated
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>Lock day</Label>
            <Input
              name="lockDay"
              type="number"
              min={1}
              max={31}
              defaultValue={settings.lockDay}
              required
            />
            <p className="text-[11px] text-muted-foreground">
              After this day, drafts cannot be edited
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>Payment day</Label>
            <Input
              name="paymentDay"
              type="number"
              min={1}
              max={28}
              defaultValue={settings.paymentDay}
              required
            />
            <p className="text-[11px] text-muted-foreground">
              Day of next month salary is credited
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Fiscal year start</Label>
            <Select value={fiscal} onValueChange={(v) => setFiscal(v ?? "4")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {MONTHS.map((m, i) => (
                  <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">Indian FY = April</p>
          </div>
          <div className="space-y-1.5">
            <Label>Default salary template</Label>
            <Select value={defaultTemplateId} onValueChange={(v) => setDefaultTemplateId(v ?? NONE)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>None</SelectItem>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name} · {t.code}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">Applied to new staff</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Rounding mode</Label>
            <Select value={roundingMode} onValueChange={(v) => setRoundingMode(v ?? "NEAREST")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="NEAREST">Nearest</SelectItem>
                <SelectItem value="UP">Up</SelectItem>
                <SelectItem value="DOWN">Down</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Round to (paise)</Label>
            <Input
              name="roundingPaise"
              type="number"
              min={1}
              max={10000}
              defaultValue={settings.roundingPaise}
              required
            />
            <p className="text-[11px] text-muted-foreground">100 = round to nearest ₹1</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Bank name</Label>
            <Input name="bankName" defaultValue={settings.bankName ?? ""} placeholder="School's payroll bank" />
          </div>
          <div className="space-y-1.5">
            <Label>Bank account</Label>
            <Input name="bankAccount" defaultValue={settings.bankAccount ?? ""} placeholder="A/C number" />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Payslip footer</Label>
            <Textarea
              name="payslipFooter"
              rows={2}
              defaultValue={settings.payslipFooter ?? ""}
              placeholder="This is a computer-generated payslip and does not require a signature."
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Internal notes</Label>
            <Textarea name="notes" rows={2} defaultValue={settings.notes ?? ""} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
