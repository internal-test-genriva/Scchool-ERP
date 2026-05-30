import { ClockIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { FilterSelect } from "@/components/filter-select";
import { DateJump } from "@/components/date-jump";
import {
  listSectionsForDay,
  listSubjectsForSection,
  getLectureForSectionDate,
} from "@/server/lecture-attendance/service";
import { LectureMarker } from "./lecture-marker";

export const dynamic = "force-dynamic";

type Search = { date?: string; sectionId?: string; subjectId?: string; period?: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
}

export default async function LectureAttendancePage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();
  const periodNumber = Number(sp.period) || 1;

  const sections = await listSectionsForDay();
  const sectionId = sp.sectionId ?? sections[0]?.id;

  const subjects = sectionId ? await listSubjectsForSection(sectionId) : [];
  const subjectId = sp.subjectId ?? null;

  const data = sectionId
    ? await getLectureForSectionDate(sectionId, new Date(`${date}T00:00:00.000Z`), periodNumber)
    : { students: [], rows: [] };

  return (
    <>
      <PageHeader
        title="Lecture-wise attendance"
        description="Mark attendance per class period. Independent from daily attendance — useful for tracking class-cuts and per-subject presence."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Lecture attendance" },
        ]}
        actions={<DateJump defaultDate={date} basePath="/admin/students/lecture-attendance" />}
      />

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          param="sectionId"
          placeholder="Select section"
          options={sections.map((s) => ({ value: s.id, label: `${s.class.name} · ${s.name}` }))}
        />
        <FilterSelect
          param="subjectId"
          placeholder="Subject (optional)"
          options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        />
        <FilterSelect
          param="period"
          placeholder="Period 1"
          options={Array.from({ length: 10 }, (_, i) => ({
            value: String(i + 1),
            label: `Period ${i + 1}`,
          }))}
        />
      </div>

      {!sectionId ? (
        <EmptyState icon={ClockIcon} title="Pick a section first" description="Use the section selector above." />
      ) : data.students.length === 0 ? (
        <EmptyState icon={ClockIcon} title="No active students" description="The selected section has no active enrollments." />
      ) : (
        <LectureMarker
          sectionId={sectionId}
          subjectId={subjectId}
          date={date}
          periodNumber={periodNumber}
          rows={data.rows.map((r) => ({
            studentId: r.student.id,
            firstName: r.student.firstName,
            lastName: r.student.lastName,
            admissionNo: r.student.admissionNo,
            rollNo: r.student.rollNo,
            photoUrl: r.student.photoUrl,
            initialStatus: r.status as "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | null,
            initialRemark: r.remark,
          }))}
        />
      )}
    </>
  );
}
