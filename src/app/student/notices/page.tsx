import { BellIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Notices"
      description="School-wide and class announcements."
      crumbs={[{ href: "/student", label: "Student" }, { label: "Notices" }]}
      icon={BellIcon}
      phase="Phase 5"
    />
  );
}
