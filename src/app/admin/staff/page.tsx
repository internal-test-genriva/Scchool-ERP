import { Suspense } from "react";
import nextDynamic from "next/dynamic";
import {
  PlusIcon, UsersIcon, UserCheckIcon, UserMinusIcon, BuildingIcon, WalletIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/stat-card";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { Pagination } from "@/components/pagination";
import { StatCardsSkeleton, FilterBarSkeleton, TableSkeleton } from "@/components/section-loader";
import {
  listStaff, listDesignations, listAllSubjects, staffStatusOptions, getStaffStats,
} from "@/server/staff/service";
import { listDepartmentsBrief } from "@/server/department/service";
import { StaffTable } from "./staff-table";

// Lazy-load the heavy Sheet form (only mounts on first "Add"/edit click).
const StaffForm = nextDynamic(
  () => import("./staff-form").then((m) => m.StaffForm),
);

export const dynamic = "force-dynamic";

type Search = {
  page?: string;
  q?: string;
  status?: string;
  designation?: string;
  departmentId?: string;
};

/**
 * Streaming page architecture — same pattern as /admin/students.
 * Page shell renders instantly; stats, filters, and table each stream
 * independently from their own data fetches.
 */
export default function StaffPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <>
      <PageHeader
        title="Staff directory"
        description="Manage all staff records, departments and payroll-eligible roles."
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Staff" }]}
        actions={
          <Suspense fallback={<Button disabled><PlusIcon className="size-4" />Add staff</Button>}>
            <AddStaffButton />
          </Suspense>
        }
      />

      <Suspense fallback={<StatCardsSkeleton count={5} />}>
        <StatsSection />
      </Suspense>

      <Suspense fallback={<FilterBarSkeleton />}>
        <FiltersSection />
      </Suspense>

      <Suspense fallback={<TableSkeleton rows={10} />}>
        <TableSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function StatsSection() {
  const stats = await getStaffStats();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <StatCard label="Total staff" value={stats.total} icon={UsersIcon} hint="Excluding deleted" />
      <StatCard label="Active" value={stats.active} icon={UserCheckIcon} />
      <StatCard label="On leave" value={stats.onLeave} icon={UserMinusIcon} />
      <StatCard label="Departments" value={stats.deptCount} icon={BuildingIcon} />
      <StatCard label="Payroll pending" value={stats.payrollDue} icon={WalletIcon} hint="Draft + approved" />
    </div>
  );
}

async function FiltersSection() {
  const [designations, departments] = await Promise.all([
    listDesignations(),
    listDepartmentsBrief(),
  ]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <SearchInput placeholder="Search by name, employee no, or email" />
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          param="departmentId"
          placeholder="All departments"
          options={departments.map((d) => ({ value: d.id, label: d.name }))}
        />
        <FilterSelect
          param="designation"
          placeholder="All designations"
          options={designations.map((d) => ({ value: d, label: d }))}
        />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={staffStatusOptions.map((s) => ({ value: s, label: s.replace("_", " ") }))}
        />
      </div>
    </div>
  );
}

async function TableSection({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const page = Number(sp.page) || 1;
  const validStatus = (staffStatusOptions as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as (typeof staffStatusOptions)[number])
    : undefined;

  const { rows, total, pageCount } = await listStaff({
    page,
    q: sp.q,
    status: validStatus,
    designation: sp.designation,
    departmentId: sp.departmentId,
  });

  return (
    <>
      <StaffTable rows={rows} />
      <Pagination page={page} pageCount={pageCount} total={total} />
    </>
  );
}

async function AddStaffButton() {
  const [subjects, departments] = await Promise.all([
    listAllSubjects(),
    listDepartmentsBrief(),
  ]);
  return (
    <StaffForm
      mode="create"
      subjects={subjects}
      departments={departments}
      trigger={
        <Button>
          <PlusIcon className="size-4" />
          Add staff
        </Button>
      }
    />
  );
}
