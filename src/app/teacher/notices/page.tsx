import { MegaphoneIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Notices"
      description="Post a notice to your class or section."
      crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Notices" }]}
      icon={MegaphoneIcon}
      phase="Phase 5"
    />
  );
}
