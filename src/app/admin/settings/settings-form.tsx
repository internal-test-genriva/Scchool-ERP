"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { PhotoUpload } from "@/components/photo-upload";
import { updateSettingsAction } from "./actions";

type Settings = {
  schoolName: string;
  shortName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  websiteUrl: string | null;
  logoUrl: string | null;
  principal: string | null;
  admissionPrefix: string;
  employeePrefix: string;
  locale: string;
  currency: string;
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const r = await updateSettingsAction(formData);
      if (r.ok) toast.success("Settings saved");
      else toast.error(r.error);
    });
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <Card>
        <CardContent className="space-y-5 p-6">
          <h3 className="text-sm font-semibold">School profile</h3>

          <Field label="School name">
            <Input name="schoolName" defaultValue={settings.schoolName} required maxLength={120} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Short name" hint="Used in the sidebar header (e.g. ‘Greenfield’).">
              <Input name="shortName" defaultValue={settings.shortName ?? ""} maxLength={60} />
            </Field>
            <Field label="Principal">
              <Input name="principal" defaultValue={settings.principal ?? ""} maxLength={120} />
            </Field>
          </div>

          <Field label="Address">
            <Textarea name="address" defaultValue={settings.address ?? ""} maxLength={500} rows={2} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Phone">
              <Input name="phone" defaultValue={settings.phone ?? ""} maxLength={40} />
            </Field>
            <Field label="Email">
              <Input name="email" type="email" defaultValue={settings.email ?? ""} />
            </Field>
            <Field label="Website">
              <Input name="websiteUrl" defaultValue={settings.websiteUrl ?? ""} placeholder="https://…" />
            </Field>
          </div>

          <PhotoUpload
            name="logoUrl"
            label="Logo"
            kind="logo"
            initialUrl={settings.logoUrl}
            fallbackText={settings.shortName ?? settings.schoolName}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-5 p-6">
          <h3 className="text-sm font-semibold">Numbering & locale</h3>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Admission prefix" hint="Used when generating student IDs.">
              <Input name="admissionPrefix" defaultValue={settings.admissionPrefix} required maxLength={10} />
            </Field>
            <Field label="Employee prefix" hint="Used when generating staff IDs.">
              <Input name="employeePrefix" defaultValue={settings.employeePrefix} required maxLength={10} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Locale">
              <Input name="locale" defaultValue={settings.locale} maxLength={10} />
            </Field>
            <Field label="Currency">
              <Input name="currency" defaultValue={settings.currency} maxLength={8} />
            </Field>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
