import { BellIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Notices"
      description="School-wide and class-specific updates."
      crumbs={[{ href: "/parent", label: "Parent" }, { label: "Notices" }]}
      icon={BellIcon}
      phase="Phase 5"
    />
  );
}
