import { CalendarCheck2Icon, BookmarkIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { ScheduleCalendar } from "@/components/schedule-calendar";
import { MonthJump } from "@/components/month-jump";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db } from "@/lib/db";
import { listAcademicEntries } from "@/server/academic-calendar/service";
import { EntryForm } from "./entry-form";
import { EntryRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const typeStyle: Record<string, string> = {
  TERM_START: "bg-emerald-50 text-emerald-700 border-emerald-200",
  TERM_END: "bg-rose-50 text-rose-700 border-rose-200",
  VACATION: "bg-amber-50 text-amber-700 border-amber-200",
  EXAM_WEEK: "bg-violet-50 text-violet-700 border-violet-200",
  ADMISSION_WINDOW: "bg-sky-50 text-sky-700 border-sky-200",
  RESULT_DAY: "bg-pink-50 text-pink-700 border-pink-200",
  ORIENTATION: "bg-teal-50 text-teal-700 border-teal-200",
  GENERAL: "bg-black/5 text-[#0a0a0a] border-black/10",
};

export default async function AcademicCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const sp = await searchParams;
  const now = new Date();
  const year = Number(sp.year ?? now.getFullYear());
  const month = Number(sp.month ?? now.getMonth() + 1);
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const monthEnd = new Date(year, month, 0).toISOString().slice(0, 10);

  const [all, monthRows, years] = await Promise.all([
    listAcademicEntries(),
    listAcademicEntries({ from: monthStart, to: monthEnd }),
    db.academicYear.findMany({ orderBy: { name: "desc" }, select: { id: true, name: true } }),
  ]);

  const published = all.filter((e) => e.isPublished).length;

  return (
    <>
      <PageHeader
        title="Academic Calendar"
        description="Term start/end, vacations, exam weeks, orientation, result days."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/schedule/event", label: "Schedule" }, { label: "Academic Calendar" }]}
        actions={
          <>
            <Badge variant="outline">●</Badge>
            <EntryForm years={years} trigger={<Button><CalendarCheck2Icon className="size-4" />New entry</Button>} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total entries" value={all.length}            icon={BookmarkIcon} />
        <StatCard label="Published"     value={published}             icon={EyeIcon} />
        <StatCard label="Drafts"        value={all.length - published} icon={EyeOffIcon} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#0a0a0a]">Month view</h2>
        <MonthJump year={year} month={month} basePath="/admin/schedule/academic-calendar" />
      </div>

      <ScheduleCalendar
        year={year}
        month={month}
        items={monthRows.map((e) => ({
          id: e.id, title: e.title, startDate: e.startDate, endDate: e.endDate, colorHex: e.colorHex,
        }))}
      />

      <h2 className="mt-4 text-sm font-semibold text-[#0a0a0a]">All entries</h2>

      {all.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2Icon}
          title="No entries yet"
          description="Add term start, vacations, exam weeks, etc."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {all.map((e) => {
                const yr = years.find((y) => y.id === e.academicYearId);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ background: e.colorHex ?? "#E85002" }} />
                        {e.title}
                      </div>
                      {e.description ? <div className="text-xs text-[#6e655c]">{e.description}</div> : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={typeStyle[e.type] ?? typeStyle.GENERAL}>
                        {e.type.replaceAll("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {e.startDate.toLocaleDateString()}
                      {e.endDate ? ` → ${e.endDate.toLocaleDateString()}` : ""}
                    </TableCell>
                    <TableCell className="text-xs">{yr?.name ?? "—"}</TableCell>
                    <TableCell>
                      {e.isPublished
                        ? <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Published</Badge>
                        : <Badge variant="outline">Draft</Badge>}
                    </TableCell>
                    <TableCell>
                      <EntryRowActions
                        row={{
                          id: e.id, title: e.title, type: e.type,
                          startDate: e.startDate.toISOString().slice(0, 10),
                          endDate: e.endDate?.toISOString().slice(0, 10) ?? null,
                          academicYearId: e.academicYearId, description: e.description,
                          colorHex: e.colorHex, isPublished: e.isPublished,
                        }}
                        years={years}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
