import { CalendarCheckIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { getStaffAttendanceForDate } from "@/server/staff-attendance/service";
import { DatePicker } from "./date-picker";
import { StaffAttendanceMarker } from "./attendance-marker";

export const dynamic = "force-dynamic";

type Search = { date?: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export default async function StaffAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();

  const rows = await getStaffAttendanceForDate(new Date(`${date}T00:00:00.000Z`));

  return (
    <>
      <PageHeader
        title="Staff attendance"
        description={`Mark daily attendance for ${date}`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Attendance" },
        ]}
        actions={<DatePicker defaultDate={date} />}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={CalendarCheckIcon}
          title="No staff to mark"
          description="Add staff first; once they exist they'll show up here for daily attendance."
        />
      ) : (
        <StaffAttendanceMarker date={date} initialRows={rows} />
      )}
    </>
  );
}
