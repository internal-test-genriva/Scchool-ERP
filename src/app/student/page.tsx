import { CalendarDaysIcon, ClipboardCheckIcon, PencilLineIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";

export default function StudentDashboard() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Hi there"
        description="Your school day at a glance."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Attendance this month" value="—" icon={ClipboardCheckIcon} />
        <StatCard label="Pending homework" value="—" icon={CalendarDaysIcon} />
        <StatCard label="Next exam" value="—" icon={PencilLineIcon} />
      </div>

      <EmptyState
        title="Your portal is being built"
        description="Attendance, homework, fees, and report cards will show up here as later phases land."
      />
    </div>
  );
}
