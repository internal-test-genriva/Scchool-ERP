import { BookMarkedIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Homework"
      description="Assigned work and due dates."
      crumbs={[{ href: "/student", label: "Student" }, { label: "Homework" }]}
      icon={BookMarkedIcon}
      phase="Phase 2"
    />
  );
}
