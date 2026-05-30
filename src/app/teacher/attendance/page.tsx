import { ClipboardListIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { requireRole } from "@/server/auth/guard";
import { getStaffByUserId } from "@/server/staff/service";
import {
  getSectionAttendance,
  listMarkableSectionsForTeacher,
} from "@/server/attendance/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { AttendanceMarker } from "./attendance-marker";
import { SectionDateForm } from "./section-date-form";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string; date?: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const session = await requireRole(["TEACHER"]);
  const staff = await getStaffByUserId(session.user.id);

  if (!staff) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Attendance"
          description="Mark your section's attendance."
          crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Attendance" }]}
        />
        <EmptyState
          icon={ClipboardListIcon}
          title="No staff profile linked"
          description="Your user account isn't linked to a staff record. Ask admin to set this up."
        />
      </div>
    );
  }

  const [sections, activeYear] = await Promise.all([
    listMarkableSectionsForTeacher(staff.id),
    getActiveAcademicYear(),
  ]);

  if (!activeYear) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Attendance"
          crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Attendance" }]}
        />
        <EmptyState
          title="No active academic year"
          description="Ask admin to set an active year before marking attendance."
        />
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Attendance"
          crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Attendance" }]}
        />
        <EmptyState
          icon={ClipboardListIcon}
          title="No sections assigned to you"
          description="You're not currently a class teacher of any section, nor assigned to any periods. Ask admin to update this."
        />
      </div>
    );
  }

  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();
  const sectionId =
    sp.sectionId && sections.some((s) => s.id === sp.sectionId)
      ? sp.sectionId
      : sections[0]!.id;

  const section = sections.find((s) => s.id === sectionId)!;
  const rows = await getSectionAttendance(
    sectionId,
    new Date(`${date}T00:00:00.000Z`),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description={`Mark daily attendance · ${activeYear.name}`}
        crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Attendance" }]}
      />

      <SectionDateForm
        sections={sections}
        defaultSectionId={sectionId}
        defaultDate={date}
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No students in this section"
          description="Once students are enrolled, they'll show up here for marking."
        />
      ) : (
        <AttendanceMarker
          sectionId={sectionId}
          sectionLabel={section.label}
          date={date}
          initialRows={rows.map((r) => ({
            studentId: r.studentId,
            admissionNo: r.admissionNo,
            rollNo: r.rollNo,
            firstName: r.firstName,
            lastName: r.lastName,
            photoUrl: r.photoUrl,
            status: r.status,
          }))}
        />
      )}
    </div>
  );
}
