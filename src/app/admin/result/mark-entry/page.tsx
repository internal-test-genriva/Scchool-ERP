import Link from "next/link";
import { HashIcon, BarChart3Icon, UsersIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { listExamActivities } from "@/server/exam-activity/service";
import { getRosterForActivity } from "@/server/mark-entry/service";
import { ActivityPicker } from "./activity-picker";
import { MarkGrid } from "./mark-grid";

export const dynamic = "force-dynamic";

export default async function MarkEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ activityId?: string }>;
}) {
  const sp = await searchParams;
  const activityId = sp.activityId;
  const activities = await listExamActivities();
  const picked = activityId ? await getRosterForActivity(activityId) : null;

  return (
    <>
      <PageHeader
        title="Mark Entry"
        description="Enter marks against an exam activity."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Mark Entry" }]}
        actions={
          <Link href="/admin/result/result-upload">
            <Button variant="outline"><HashIcon className="size-4" />Bulk upload CSV</Button>
          </Link>
        }
      />

      <ActivityPicker
        value={activityId}
        activities={activities.map((a) => ({ id: a.id, name: a.name, date: a.examDate.toISOString().slice(0, 10) }))}
      />

      {!picked || !picked.activity ? (
        <EmptyState
          icon={HashIcon}
          title="Pick an activity above"
          description="Select an exam activity to start entering marks."
        />
      ) : picked.students.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No students enrolled"
          description="Map students to the activity's class / section / academic year first."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Students"   value={picked.students.length} icon={UsersIcon} />
            <StatCard label="Entered"    value={picked.marks.length} icon={HashIcon} />
            <StatCard label="Total marks" value={picked.activity.totalMarks} icon={BarChart3Icon} />
            <StatCard label="Pass marks"  value={picked.activity.passMarks} icon={HashIcon} />
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-black/5 bg-[var(--brand-3,#fff1e6)]/40 p-3 text-sm">
            <span className="font-semibold">{picked.activity.name}</span>
            <Badge variant="outline">{picked.activity.status}</Badge>
            <span className="text-xs text-[#6e655c]">{new Date(picked.activity.examDate).toLocaleDateString()}</span>
            {picked.activity.startTime ? <span className="text-xs text-[#6e655c]">· {picked.activity.startTime}-{picked.activity.endTime ?? ""}</span> : null}
            {picked.activity.room ? <span className="text-xs text-[#6e655c]">· {picked.activity.room}</span> : null}
          </div>

          <MarkGrid
            activityId={picked.activity.id}
            totalMarks={picked.activity.totalMarks}
            passMarks={picked.activity.passMarks}
            students={picked.students}
            existing={picked.marks.map((m) => ({
              studentId: m.studentId,
              marksObtained: m.marksObtained,
              status: m.status,
              remark: m.remark,
            }))}
          />
        </>
      )}
    </>
  );
}
