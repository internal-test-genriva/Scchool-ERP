import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { getResultSetting } from "@/server/result-setting/service";
import { listResultConfigs } from "@/server/result-config/service";
import { SettingForm } from "./setting-form";

export const dynamic = "force-dynamic";

export default async function ResultSettingPage() {
  const [setting, configs] = await Promise.all([getResultSetting(), listResultConfigs()]);

  return (
    <>
      <PageHeader
        title="Setting"
        description="Global flags that control how result cards behave."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Setting" }]}
        actions={<Badge>New</Badge>}
      />

      <SettingForm
        initial={{
          showRanking: setting.showRanking,
          rankingScope: setting.rankingScope as "SECTION" | "CLASS" | "SCHOOL",
          showAttendance: setting.showAttendance,
          showRemarks: setting.showRemarks,
          showSignature: setting.showSignature,
          defaultConfigId: setting.defaultConfigId ?? "",
          resultPublishLocked: setting.resultPublishLocked,
          parentCanDownload: setting.parentCanDownload,
          studentCanDownload: setting.studentCanDownload,
          schoolLogoOnReport: setting.schoolLogoOnReport,
          notes: setting.notes ?? "",
        }}
        configs={configs.map((c) => ({ id: c.id, name: c.name }))}
      />
    </>
  );
}
