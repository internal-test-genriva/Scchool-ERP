import { CalendarDaysIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Timetable"
      description="Build per-section timetables and detect clashes."
      crumbs={[{ href: "/admin", label: "Admin" }, { label: "Timetable" }]}
      icon={CalendarDaysIcon}
      phase="Phase 2"
      details="Drag-drop grid editor with teacher-clash + subject-conflict detection. Teachers see their day on their dashboard, parents see their child's section grid."
    />
  );
}
