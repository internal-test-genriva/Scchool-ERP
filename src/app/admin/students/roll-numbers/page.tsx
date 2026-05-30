import { HashIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { FilterSelect } from "@/components/filter-select";
import { listForSectionWithRoll } from "@/server/student/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { RollNumberAssigner } from "./roll-assigner";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string };

export default async function RollNumbersPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const activeYear = await getActiveAcademicYear();
  const sections = activeYear ? await listSectionsBriefForYear(activeYear.id) : [];

  const sectionId = sp.sectionId ?? sections[0]?.id ?? "";
  const rows = sectionId ? await listForSectionWithRoll(sectionId) : [];

  return (
    <>
      <PageHeader
        title="Roll numbers"
        description="Auto-assign roll numbers per section by alphabet, DOB, admission number, or manual override."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Roll numbers" },
        ]}
      />

      {!activeYear ? (
        <EmptyState
          icon={HashIcon}
          title="No active academic year"
          description="Set an academic year as active before assigning roll numbers."
        />
      ) : (
        <>
          <FilterSelect
            param="sectionId"
            placeholder="Select section"
            options={sections.map((s) => ({ value: s.id, label: s.label }))}
          />
          {sectionId && rows.length > 0 ? (
            <RollNumberAssigner sectionId={sectionId} rows={rows.map((r) => ({
              ...r,
              dob: r.dob ? new Date(r.dob).toISOString() : null,
            }))} />
          ) : sectionId ? (
            <EmptyState icon={HashIcon} title="No active students in this section" description="Add students or move them to this section first." />
          ) : null}
        </>
      )}
    </>
  );
}
