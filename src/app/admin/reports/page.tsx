import { FileTextIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Reports"
      description="Exports for attendance, fees, marks, directories."
      crumbs={[{ href: "/admin", label: "Admin" }, { label: "Reports" }]}
      icon={FileTextIcon}
      phase="Phase 6"
      details="Attendance % per student/section, fee collection by date range, marks analysis (pass %, toppers), student & staff directory CSV/PDF exports."
    />
  );
}
