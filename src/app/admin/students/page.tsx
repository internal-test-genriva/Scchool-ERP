import { Suspense } from "react";
import nextDynamic from "next/dynamic";
import Link from "next/link";
import {
  PlusIcon, UploadIcon, GraduationCapIcon, UserCheckIcon, UsersIcon, UserMinusIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { Pagination } from "@/components/pagination";
import { StatCard } from "@/components/stat-card";
import { StatCardsSkeleton, FilterBarSkeleton, TableSkeleton } from "@/components/section-loader";
import {
  listStudents, studentStats, studentStatusOptions,
} from "@/server/student/service";
import { listClassesWithCounts, listSectionsBriefForYear } from "@/server/class-section/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { StudentsTable } from "./students-table";

// Lazy-load the heavy create/edit Sheet form (only needed when admin clicks
// "Add"). Cuts ~30KB off the initial bundle; the button + label still SSR
// instantly. The full sheet code only loads on first interaction.
const StudentForm = nextDynamic(
  () => import("./student-form").then((m) => m.StudentForm),
);

export const dynamic = "force-dynamic";

type Search = {
  page?: string;
  q?: string;
  classId?: string;
  sectionId?: string;
  status?: string;
  showDeleted?: string;
};

/**
 * Streaming page architecture (Next.js App Router + React Suspense).
 *
 * The page itself does NOT await any data — it sets up the layout shell
 * and four Suspense boundaries. Each section is an async Server Component
 * that does its OWN data fetch. React streams them in independently as
 * each one resolves:
 *
 *   instant   PageHeader (no data needed)
 *   ~300ms    StatsSection      (4 stat cards stream when stats query resolves)
 *   ~250ms    FiltersSection    (3 dropdowns stream when classes+sections resolve)
 *   ~500ms    TableSection      (table streams when listStudents resolves)
 *
 * vs the previous "await everything → render once" pattern which took
 * max(stats, filters, table) before painting anything.
 */
export default function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        // Description switched to a stable, no-data line so the header
        // renders instantly. Live counts live in the stats cards below.
        description="Manage active students, enrollments and bulk imports."
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Students" }]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/students/import">
                <UploadIcon className="size-4" />
                Bulk import
              </Link>
            </Button>
            <Suspense fallback={<Button disabled><PlusIcon className="size-4" />Add student</Button>}>
              <AddStudentButton />
            </Suspense>
          </div>
        }
      />

      <Suspense fallback={<StatCardsSkeleton count={4} />}>
        <StatsSection />
      </Suspense>

      <Suspense fallback={<FilterBarSkeleton />}>
        <FiltersSection searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<TableSkeleton rows={10} />}>
        <TableSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/* ─── Section: stats cards ───────────────────────────────────────────────
 * Own data fetch + own Suspense boundary. Streams independently from
 * everything else on the page.
 */
async function StatsSection() {
  const stats = await studentStats();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard
        label="Total"
        value={stats.total}
        icon={GraduationCapIcon}
        hint={`${stats.enrolledThisYear} enrolled`}
      />
      <StatCard
        label="Male"
        value={stats.male}
        icon={UsersIcon}
        hint={`${stats.total > 0 ? Math.round((stats.male / stats.total) * 100) : 0}%`}
      />
      <StatCard
        label="Female"
        value={stats.female}
        icon={UserCheckIcon}
        hint={`${stats.total > 0 ? Math.round((stats.female / stats.total) * 100) : 0}%`}
      />
      <StatCard
        label="Left / Alumni"
        value={stats.left + stats.alumni}
        icon={UserMinusIcon}
        hint={`${stats.alumni} alumni`}
      />
    </div>
  );
}

/* ─── Section: filter bar (classes + sections + status dropdowns) ──────── */
async function FiltersSection({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const [classes, activeYear] = await Promise.all([
    listClassesWithCounts(),
    getActiveAcademicYear(),
  ]);
  const sections = activeYear ? await listSectionsBriefForYear(activeYear.id) : [];
  const sectionsForChosenClass = sp.classId
    ? sections.filter((s) => s.classId === sp.classId)
    : sections;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <SearchInput placeholder="Search by name, admission no, or email" />
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          param="classId"
          placeholder="All classes"
          options={classes.map((c) => ({ value: c.id, label: c.name }))}
        />
        <FilterSelect
          param="sectionId"
          placeholder="All sections"
          options={sectionsForChosenClass.map((s) => ({ value: s.id, label: s.label }))}
        />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={studentStatusOptions.map((s) => ({ value: s, label: s }))}
        />
      </div>
    </div>
  );
}

/* ─── Section: table + pagination ──────────────────────────────────────── */
async function TableSection({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const page = Number(sp.page) || 1;
  const validStatus = (studentStatusOptions as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as (typeof studentStatusOptions)[number])
    : undefined;

  // listStudents is the slow query; sections list parallelises with it.
  const [activeYear, listResult] = await Promise.all([
    getActiveAcademicYear(),
    listStudents({
      page,
      q: sp.q,
      classId: sp.classId,
      sectionId: sp.sectionId,
      status: validStatus,
      includeDeleted: sp.showDeleted === "1",
    }),
  ]);
  const sections = activeYear ? await listSectionsBriefForYear(activeYear.id) : [];

  return (
    <>
      <StudentsTable rows={listResult.rows} sections={sections} />
      <Pagination page={page} pageCount={listResult.pageCount} total={listResult.total} />
    </>
  );
}

/* ─── Section: header action ─ needs sections for the create-form dropdown */
async function AddStudentButton() {
  const activeYear = await getActiveAcademicYear();
  const sections = activeYear ? await listSectionsBriefForYear(activeYear.id) : [];
  return (
    <StudentForm
      mode="create"
      sections={sections}
      trigger={
        <Button>
          <PlusIcon className="size-4" />
          Add student
        </Button>
      }
    />
  );
}
