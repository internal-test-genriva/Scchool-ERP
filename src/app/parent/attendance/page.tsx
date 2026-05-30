import { ClipboardListIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Attendance"
      description="Your child's attendance month-by-month."
      crumbs={[{ href: "/parent", label: "Parent" }, { label: "Attendance" }]}
      icon={ClipboardListIcon}
      phase="Phase 2"
    />
  );
}
