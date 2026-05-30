import { CameraIcon, ImageIcon, ClockIcon, SchoolIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { db } from "@/lib/db";
import { listTimetablePhotos } from "@/server/timetable-photo/service";
import { PhotoForm } from "./photo-form";
import { PhotoRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function TimetablePhotoPage() {
  const [rows, classes, sections, years] = await Promise.all([
    listTimetablePhotos(),
    db.class.findMany({ orderBy: { rank: "asc" }, select: { id: true, name: true } }),
    db.section.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, classId: true } }),
    db.academicYear.findMany({ orderBy: { name: "desc" }, select: { id: true, name: true } }),
  ]);

  const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000);
  const recent = rows.filter((r) => r.uploadedAt >= sevenDaysAgo).length;
  const classesCovered = new Set(rows.map((r) => r.classId).filter(Boolean)).size;

  return (
    <>
      <PageHeader
        title="Time Table (Photo Upload)"
        description="When the timetable is on paper — snap, upload, tag by section."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/schedule/event", label: "Schedule" }, { label: "Time Table" }]}
        actions={
          <PhotoForm
            classes={classes} sections={sections} years={years}
            trigger={<Button><CameraIcon className="size-4" />Upload photo</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total photos" value={rows.length}  icon={ImageIcon} />
        <StatCard label="Last 7 days"  value={recent}        icon={ClockIcon} />
        <StatCard label="Classes covered" value={classesCovered} icon={SchoolIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={CameraIcon}
          title="No timetable photos yet"
          description="Snap a photo of the printed timetable and upload it."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => {
            const cls = classes.find((c) => c.id === p.classId);
            const sec = sections.find((s) => s.id === p.sectionId);
            return (
              <Card key={p.id} className="overflow-hidden">
                <a href={p.photoUrl} target="_blank" rel="noopener noreferrer" className="block aspect-video bg-black/[.04]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.photoUrl} alt={p.title} className="size-full object-cover" />
                </a>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0a0a0a]">{p.title}</p>
                      <p className="text-xs text-[#6e655c]">
                        {cls?.name ?? "All classes"}{sec ? ` · ${sec.name}` : ""}
                      </p>
                    </div>
                    <PhotoRowActions
                      row={{
                        id: p.id, title: p.title, classId: p.classId, sectionId: p.sectionId,
                        academicYearId: p.academicYearId, photoUrl: p.photoUrl,
                        weekStart: p.weekStart?.toISOString().slice(0, 10) ?? null,
                        notes: p.notes,
                      }}
                      classes={classes} sections={sections} years={years}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6e655c]">
                    {p.weekStart ? <Badge variant="outline">Wk of {p.weekStart.toLocaleDateString()}</Badge> : null}
                    <span>Uploaded {p.uploadedAt.toLocaleDateString()}</span>
                  </div>
                  {p.notes ? <p className="line-clamp-2 text-xs text-[#6e655c]">{p.notes}</p> : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
