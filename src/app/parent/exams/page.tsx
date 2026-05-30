import { PencilLineIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Exams & report cards"
      description="Schedule, marks, and downloadable PDFs."
      crumbs={[{ href: "/parent", label: "Parent" }, { label: "Exams" }]}
      icon={PencilLineIcon}
      phase="Phase 4"
    />
  );
}
