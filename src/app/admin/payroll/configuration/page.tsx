import { PageHeader } from "@/components/page-header";
import { getPayrollSettings } from "@/server/payroll-settings/service";
import { listTemplates } from "@/server/salary-template/service";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function ConfigurationPage() {
  const [settings, templates] = await Promise.all([
    getPayrollSettings(),
    listTemplates(),
  ]);

  return (
    <>
      <PageHeader
        title="Salary configuration"
        description="Payroll-level settings: when to run, when to lock, rounding mode, default template, bank for disbursement."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Configuration" },
        ]}
      />

      <SettingsForm
        settings={settings}
        templates={templates.map((t) => ({ id: t.id, name: t.name, code: t.code }))}
      />
    </>
  );
}
