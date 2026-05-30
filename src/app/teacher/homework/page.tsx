import { BookMarkedIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Homework"
      description="Assign homework with attachments and due dates."
      crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Homework" }]}
      icon={BookMarkedIcon}
      phase="Phase 2"
    />
  );
}
