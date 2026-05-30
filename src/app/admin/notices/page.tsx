import { MegaphoneIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Notices"
      description="School-wide or targeted announcements."
      crumbs={[{ href: "/admin", label: "Admin" }, { label: "Notices" }]}
      icon={MegaphoneIcon}
      phase="Phase 5"
      details="Post a notice targeted at all, a role, a specific class or section. Fans out as in-app, email, and optionally SMS. Delivery report included."
    />
  );
}
