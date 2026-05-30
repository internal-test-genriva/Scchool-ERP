import { PageHeader } from "@/components/page-header";
import { getSchoolSettings } from "@/server/settings/service";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSchoolSettings();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="School profile, numbering, and locale. Changes are audit-logged."
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Settings" }]}
      />
      <SettingsForm settings={settings} />
    </div>
  );
}
