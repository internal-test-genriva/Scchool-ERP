import { PencilLineIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Exams & results"
      description="Schedule, marks, and report cards."
      crumbs={[{ href: "/student", label: "Student" }, { label: "Exams" }]}
      icon={PencilLineIcon}
      phase="Phase 4"
    />
  );
}
