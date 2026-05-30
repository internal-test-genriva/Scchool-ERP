import {
  VideoIcon, RadioIcon, CalendarDaysIcon, CheckCircleIcon, ExternalLinkIcon, PlusIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { FilterSelect } from "@/components/filter-select";
import {
  listLiveClasses, liveClassStats, liveClassStatuses,
} from "@/server/live-class/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { LiveClassForm } from "./live-class-form";
import { LiveClassRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string; status?: string };

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  SCHEDULED: "outline",
  LIVE: "default",
  ENDED: "secondary",
  CANCELLED: "destructive",
};

export default async function LiveClassPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const status = (liveClassStatuses as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as (typeof liveClassStatuses)[number])
    : undefined;

  const activeYear = await getActiveAcademicYear();
  const [rows, stats, sections, subjects, staff] = await Promise.all([
    listLiveClasses({ sectionId: sp.sectionId, status }),
    liveClassStats(),
    activeYear ? listSectionsBriefForYear(activeYear.id) : Promise.resolve([]),
    db.subject.findMany({ orderBy: { name: "asc" } }),
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Live Class"
        description="Schedule Zoom / Meet / Jitsi sessions per section. Recordings can be attached after."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/lms/live-class", label: "LMS" },
          { label: "Live Class" },
        ]}
        actions={
          <LiveClassForm
            sections={sections}
            subjects={subjects}
            staff={staff}
            trigger={<Button><PlusIcon className="size-4" />Schedule class</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon={VideoIcon} />
        <StatCard label="Scheduled" value={stats.scheduled} icon={CalendarDaysIcon} />
        <StatCard label="Live now" value={stats.live} icon={RadioIcon} />
        <StatCard label="Today" value={stats.upcomingToday} icon={CalendarDaysIcon} />
        <StatCard label="Ended" value={stats.ended} icon={CheckCircleIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          param="sectionId"
          placeholder="All sections"
          options={sections.map((s) => ({ value: s.id, label: s.label }))}
        />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={liveClassStatuses.map((s) => ({ value: s, label: s }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={VideoIcon}
          title="No live classes scheduled"
          description="Use Schedule class to create your first session."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((c) => {
            const subj = subjects.find((s) => s.id === c.subjectId);
            const sec = sections.find((s) => s.id === c.sectionId);
            const host = staff.find((s) => s.id === c.hostId);
            return (
              <Card key={c.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#0a0a0a]">{c.title}</p>
                      <Badge variant={STATUS_VARIANT[c.status]} className="text-[10px]">
                        {c.status === "LIVE" ? (
                          <span className="flex items-center gap-1">
                            <span className="inline-block size-1.5 animate-pulse rounded-full bg-white" />
                            LIVE
                          </span>
                        ) : c.status}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">{c.platform.replace("_", " ")}</Badge>
                      {c.recurrence !== "NONE" ? (
                        <Badge variant="outline" className="text-[10px]">{c.recurrence}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-[#6e655c]">
                      {sec?.label ?? c.sectionId}
                      {subj ? ` · ${subj.name}` : ""}
                      {host ? ` · Host: ${host.firstName} ${host.lastName}` : ""}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-[#3a3530]">
                      🗓 {formatDateTime(c.scheduledAt)} · {c.durationMinutes} min
                    </p>
                    {c.description ? (
                      <p className="mt-2 line-clamp-2 text-xs text-[#6e655c]">{c.description}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button asChild size="sm">
                      <a href={c.meetingUrl} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon className="size-3.5" />
                        {c.status === "LIVE" ? "Join" : "Open link"}
                      </a>
                    </Button>
                    {c.recordingUrl ? (
                      <Button asChild size="sm" variant="outline">
                        <a href={c.recordingUrl} target="_blank" rel="noreferrer">
                          <VideoIcon className="size-3.5" /> Recording
                        </a>
                      </Button>
                    ) : null}
                    <LiveClassRowActions
                      liveClass={{
                        id: c.id,
                        title: c.title,
                        description: c.description,
                        sectionId: c.sectionId,
                        subjectId: c.subjectId,
                        hostId: c.hostId,
                        scheduledAt: c.scheduledAt,
                        durationMinutes: c.durationMinutes,
                        platform: c.platform,
                        meetingUrl: c.meetingUrl,
                        meetingId: c.meetingId,
                        passcode: c.passcode,
                        recurrence: c.recurrence,
                        recordingUrl: c.recordingUrl,
                        status: c.status,
                        notes: c.notes,
                      }}
                      sections={sections}
                      subjects={subjects}
                      staff={staff}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
