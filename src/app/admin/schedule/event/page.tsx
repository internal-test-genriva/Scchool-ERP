import {
  PartyPopperIcon, CalendarDaysIcon, CalendarPlus2Icon, XCircleIcon, MapPinIcon, ClockIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { ScheduleCalendar } from "@/components/schedule-calendar";
import { MonthJump } from "@/components/month-jump";
import { listEvents, eventStats } from "@/server/event/service";
import { EventForm } from "./event-form";
import { EventRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const categoryStyle: Record<string, string> = {
  ACADEMIC: "bg-blue-50 text-blue-700 border-blue-200",
  CULTURAL: "bg-violet-50 text-violet-700 border-violet-200",
  SPORTS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARENT_MEETING: "bg-amber-50 text-amber-700 border-amber-200",
  ASSEMBLY: "bg-slate-50 text-slate-700 border-slate-200",
  EXAM: "bg-rose-50 text-rose-700 border-rose-200",
  HOLIDAY: "bg-yellow-50 text-yellow-700 border-yellow-200",
  CELEBRATION: "bg-pink-50 text-pink-700 border-pink-200",
  TRIP: "bg-teal-50 text-teal-700 border-teal-200",
  OTHER: "bg-black/5 text-[#0a0a0a] border-black/10",
};

export default async function EventPage({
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

  const [rows, stats] = await Promise.all([
    listEvents({ from: monthStart, to: monthEnd }),
    eventStats(),
  ]);
  const allRows = await listEvents();

  return (
    <>
      <PageHeader
        title="Event"
        description="School events — sports, cultural, parent meetings, trips."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/schedule/event", label: "Schedule" }, { label: "Event" }]}
        actions={<EventForm trigger={<Button><PartyPopperIcon className="size-4" />New event</Button>} />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total"        value={stats.total}      icon={PartyPopperIcon} />
        <StatCard label="Upcoming"     value={stats.upcoming}   icon={CalendarPlus2Icon} />
        <StatCard label="This month"   value={stats.thisMonth}  icon={CalendarDaysIcon} />
        <StatCard label="Cancelled"    value={stats.cancelled}  icon={XCircleIcon} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#0a0a0a]">Month view</h2>
        <MonthJump year={year} month={month} basePath="/admin/schedule/event" />
      </div>

      <ScheduleCalendar
        year={year}
        month={month}
        items={rows.map((e) => ({
          id: e.id, title: e.title, startDate: e.startDate, endDate: e.endDate, colorHex: e.colorHex,
        }))}
      />

      <h2 className="mt-4 text-sm font-semibold text-[#0a0a0a]">Upcoming events</h2>

      {allRows.length === 0 ? (
        <EmptyState
          icon={PartyPopperIcon}
          title="No events yet"
          description="Create one and it'll appear in the calendar above."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {allRows.slice(0, 18).map((e) => (
            <Card key={e.id} className={e.cancelled ? "opacity-60" : ""}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className="mt-1 size-2.5 shrink-0 rounded-full"
                      style={{ background: e.colorHex ?? "#E85002" }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0a0a0a]">{e.title}</p>
                      <Badge variant="outline" className={categoryStyle[e.category] ?? categoryStyle.OTHER}>
                        {e.category.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <EventRowActions
                    row={{
                      id: e.id, title: e.title, category: e.category, audience: e.audience,
                      startDate: e.startDate.toISOString().slice(0, 10),
                      endDate: e.endDate?.toISOString().slice(0, 10) ?? null,
                      startTime: e.startTime, endTime: e.endTime, location: e.location,
                      description: e.description, colorHex: e.colorHex, coverUrl: e.coverUrl,
                      organizer: e.organizer, classId: e.classId, sectionId: e.sectionId,
                      isPublic: e.isPublic, cancelled: e.cancelled,
                    }}
                  />
                </div>
                {e.description ? <p className="line-clamp-2 text-xs text-[#6e655c]">{e.description}</p> : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6e655c]">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDaysIcon className="size-3.5" />
                    {e.startDate.toLocaleDateString()}{e.endDate ? ` → ${e.endDate.toLocaleDateString()}` : ""}
                  </span>
                  {e.startTime ? <span className="inline-flex items-center gap-1"><ClockIcon className="size-3.5" />{e.startTime}{e.endTime ? `-${e.endTime}` : ""}</span> : null}
                  {e.location ? <span className="inline-flex items-center gap-1"><MapPinIcon className="size-3.5" />{e.location}</span> : null}
                </div>
                {e.cancelled ? <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">Cancelled</Badge> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
