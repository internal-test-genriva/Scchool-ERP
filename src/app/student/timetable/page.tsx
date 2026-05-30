import { CalendarDaysIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Timetable"
      description="Your weekly class schedule."
      crumbs={[{ href: "/student", label: "Student" }, { label: "Timetable" }]}
      icon={CalendarDaysIcon}
      phase="Phase 2"
    />
  );
}
