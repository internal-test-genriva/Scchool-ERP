import { CalendarDaysIcon, ClipboardCheckIcon, PencilLineIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";

export default function TeacherDashboard() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="My day"
        description="Your periods, attendance, and pending tasks."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Periods today" value="—" icon={CalendarDaysIcon} />
        <StatCard label="Attendance to mark" value="—" icon={ClipboardCheckIcon} />
        <StatCard label="Marks pending" value="—" icon={PencilLineIcon} />
      </div>

      <EmptyState
        icon={CalendarDaysIcon}
        title="Timetable & attendance arrive in Phase 2"
        description="Once timetables and attendance ship, this page will show your day at a glance."
      />
    </div>
  );
}
