import { SunIcon, CalendarRangeIcon, CalendarPlus2Icon, CalendarDaysIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScheduleCalendar } from "@/components/schedule-calendar";
import { MonthJump } from "@/components/month-jump";
import { listHolidays, holidayStats } from "@/server/holiday/service";

import { HolidayForm } from "./holiday-form";
import { HolidayRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const typeStyle: Record<string, string> = {
  GAZETTED: "bg-rose-50 text-rose-700 border-rose-200",
  RESTRICTED: "bg-amber-50 text-amber-700 border-amber-200",
  LOCAL: "bg-sky-50 text-sky-700 border-sky-200",
  SCHOOL: "bg-violet-50 text-violet-700 border-violet-200",
  OTHER: "bg-black/5 text-[#0a0a0a] border-black/10",
};

const typeColor: Record<string, string> = {
  GAZETTED: "#f43f5e",
  RESTRICTED: "#f59e0b",
  LOCAL: "#0ea5e9",
  SCHOOL: "#8b5cf6",
  OTHER: "#64748b",
};

export default async function HolidaysPage({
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

  const [rows, stats, monthRows] = await Promise.all([
    listHolidays({ from: `${year}-01-01`, to: `${year}-12-31` }),
    holidayStats(),
    listHolidays({ from: monthStart, to: monthEnd }),
  ]);

  return (
    <>
      <PageHeader
        title="Holidays"
        description="School holidays — auto-marked on attendance."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/schedule/event", label: "Schedule" }, { label: "Holidays" }]}
        actions={
          <>
            <Badge variant="outline">●</Badge>
            <HolidayForm trigger={<Button><SunIcon className="size-4" />New holiday</Button>} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total"     value={stats.total}     icon={SunIcon} />
        <StatCard label="This year" value={stats.thisYear}  icon={CalendarRangeIcon} />
        <StatCard label="This month" value={stats.thisMonth} icon={CalendarDaysIcon} />
        <StatCard label="Upcoming"  value={stats.upcoming}  icon={CalendarPlus2Icon} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#0a0a0a]">Month view</h2>
        <MonthJump year={year} month={month} basePath="/admin/schedule/holidays" />
      </div>

      <ScheduleCalendar
        year={year}
        month={month}
        items={monthRows.map((h) => ({
          id: h.id, title: h.name, startDate: h.date, colorHex: typeColor[h.type] ?? "#E85002",
        }))}
      />

      <h2 className="mt-4 text-sm font-semibold text-[#0a0a0a]">All holidays this year</h2>

      {rows.length === 0 ? (
        <EmptyState
          icon={SunIcon}
          title="No holidays yet"
          description="Add the year's holidays — they'll show on the calendar and on attendance."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-40">Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-mono text-xs">
                    {h.date.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
                  </TableCell>
                  <TableCell className="font-medium">{h.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={typeStyle[h.type] ?? typeStyle.OTHER}>{h.type}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-[#6e655c]">{h.description ?? "—"}</TableCell>
                  <TableCell>
                    <HolidayRowActions row={{
                      id: h.id, name: h.name, date: h.date.toISOString().slice(0, 10),
                      type: h.type, description: h.description,
                    }} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
