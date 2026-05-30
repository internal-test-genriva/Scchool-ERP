import {
  ContactRoundIcon, SmileIcon, AlertCircleIcon, AlertTriangleIcon, BellIcon, LockIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { cn } from "@/lib/utils";
import { listRemarks, remarkStats, remarkTypes, remarkSubjects } from "@/server/remark/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { formatDate, initials } from "@/lib/format";
import { RemarkForm } from "./remark-form";
import { RemarkRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; type?: string; subject?: string };

const TYPE_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  POSITIVE: "default",
  NEUTRAL: "secondary",
  CONCERN: "outline",
  DISCIPLINARY: "destructive",
};

const TYPE_ACCENT: Record<string, string> = {
  POSITIVE: "border-emerald-200 bg-emerald-50",
  NEUTRAL: "border-[#e6dfd3] bg-white",
  CONCERN: "border-amber-200 bg-amber-50",
  DISCIPLINARY: "border-rose-200 bg-rose-50",
};

export default async function RemarkPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const type = (remarkTypes as readonly string[]).includes(sp.type ?? "")
    ? (sp.type as (typeof remarkTypes)[number])
    : undefined;
  const subject = (remarkSubjects as readonly string[]).includes(sp.subject ?? "")
    ? (sp.subject as (typeof remarkSubjects)[number])
    : undefined;

  const [rows, stats, students] = await Promise.all([
    listRemarks({ q: sp.q, type, subject }),
    remarkStats(),
    listAllStudentsBrief(),
  ]);
  const studentMap = new Map(students.map((s) => [s.id, s]));

  return (
    <>
      <PageHeader
        title="Remark"
        description="Per-student observations from teachers — positive, neutral, concern, or disciplinary."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/assessment/remark", label: "Assessment" },
          { label: "Remark" },
        ]}
        actions={
          <RemarkForm
            students={students}
            trigger={<Button><ContactRoundIcon className="size-4" />New remark</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon={ContactRoundIcon} />
        <StatCard label="Positive" value={stats.positive} icon={SmileIcon} />
        <StatCard label="Concern" value={stats.concern} icon={AlertCircleIcon} />
        <StatCard label="Disciplinary" value={stats.disciplinary} icon={AlertTriangleIcon} />
        <StatCard label="Follow-up (7d)" value={stats.followUpDue} icon={BellIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search title or message" />
        <FilterSelect
          param="type"
          placeholder="All types"
          options={remarkTypes.map((t) => ({ value: t, label: t }))}
        />
        <FilterSelect
          param="subject"
          placeholder="All subjects"
          options={remarkSubjects.map((s) => ({ value: s, label: s }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ContactRoundIcon}
          title="No remarks recorded"
          description="Use New remark to log an observation."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const s = studentMap.get(r.studentId);
            const name = s ? `${s.firstName} ${s.lastName}` : "Unknown";
            return (
              <Card key={r.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="size-10">
                        {s?.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
                        <AvatarFallback>{initials(name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0a0a0a]">{name}</p>
                        <p className="text-[11px] text-[#6e655c]">{s?.admissionNo ?? "—"} · {formatDate(r.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={TYPE_VARIANT[r.type]} className="text-[10px]">{r.type}</Badge>
                      <Badge variant="secondary" className="text-[10px]">{r.subject}</Badge>
                      {r.isPrivate ? (
                        <Badge variant="outline" className="gap-1 text-[10px]">
                          <LockIcon className="size-3" /> Private
                        </Badge>
                      ) : null}
                      {r.parentNotified ? (
                        <Badge variant="outline" className="gap-1 text-[10px]">
                          <BellIcon className="size-3" /> Parent
                        </Badge>
                      ) : null}
                      <RemarkRowActions
                        remark={{
                          id: r.id,
                          studentId: r.studentId,
                          type: r.type,
                          subject: r.subject,
                          title: r.title,
                          message: r.message,
                          date: r.date,
                          isPrivate: r.isPrivate,
                          parentNotified: r.parentNotified,
                          followUpOn: r.followUpOn,
                        }}
                        students={students}
                      />
                    </div>
                  </div>

                  <div className={cn("rounded-xl border p-3", TYPE_ACCENT[r.type] ?? "border-[#e6dfd3] bg-white")}>
                    <p className="text-sm font-semibold text-[#0a0a0a]">{r.title}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#3a3530]">{r.message}</p>
                  </div>

                  {r.followUpOn ? (
                    <p className="inline-flex items-center gap-1.5 text-[11px] text-[#6e655c]">
                      <BellIcon className="size-3" /> Follow-up on {formatDate(r.followUpOn)}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
