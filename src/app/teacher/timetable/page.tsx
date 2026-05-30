import { CalendarDaysIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="My timetable"
      description="Your week, your periods."
      crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Timetable" }]}
      icon={CalendarDaysIcon}
      phase="Phase 2"
    />
  );
}
