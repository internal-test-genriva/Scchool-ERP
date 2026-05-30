import { HeartHandshakeIcon, AlertCircleIcon, BellIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { FilterSelect } from "@/components/filter-select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listSessions, counsellingStats } from "@/server/counselling/service";
import type { CounsellingSeverity, CounsellingType } from "@prisma/client";
import { listAllStudentsBrief } from "@/server/student/service";
import { db } from "@/lib/db";
import { initials, formatDate } from "@/lib/format";
import { CounsellingForm } from "./counselling-form";
import { CounsellingRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const TYPES = ["ACADEMIC", "BEHAVIORAL", "EMOTIONAL", "CAREER", "PARENT_MEETING", "OTHER"] as const;
const SEVERITIES = ["LOW", "MEDIUM", "HIGH"] as const;

type Search = { type?: string; severity?: string };

const SEVERITY_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  LOW: "secondary",
  MEDIUM: "outline",
  HIGH: "destructive",
};

export default async function CounsellingPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const type = (TYPES as readonly string[]).includes(sp.type ?? "") ? (sp.type as CounsellingType) : undefined;
  const severity = (SEVERITIES as readonly string[]).includes(sp.severity ?? "") ? (sp.severity as CounsellingSeverity) : undefined;

  const [rows, stats, students, counsellors] = await Promise.all([
    listSessions({ type, severity }),
    counsellingStats(),
    listAllStudentsBrief(),
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true, firstName: true, lastName: true, designation: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Counselling"
        description="Counsellor session log per student: type, severity, observations, follow-up."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Counselling" },
        ]}
        actions={<CounsellingForm students={students} counsellors={counsellors} />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total sessions" value={stats.total} icon={HeartHandshakeIcon} />
        <StatCard label="Follow-up due" value={stats.followUp} icon={BellIcon} />
        <StatCard label="High severity" value={stats.high} icon={AlertCircleIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          param="type"
          placeholder="All types"
          options={TYPES.map((t) => ({ value: t, label: t }))}
        />
        <FilterSelect
          param="severity"
          placeholder="All severities"
          options={SEVERITIES.map((t) => ({ value: t, label: t }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={HeartHandshakeIcon} title="No sessions yet" description="Log your first counselling session." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Date</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Topic</TableHead>
                <TableHead>Counsellor</TableHead>
                <TableHead>Follow-up</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => {
                const name = `${c.student.firstName} ${c.student.lastName}`;
                return (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm tabular-nums">{formatDate(c.date)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {c.student.photoUrl ? <AvatarImage src={c.student.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{c.student.admissionNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="secondary" className="text-[10px]">{c.type}</Badge></TableCell>
                    <TableCell><Badge variant={SEVERITY_VARIANT[c.severity]} className="text-[10px]">{c.severity}</Badge></TableCell>
                    <TableCell className="max-w-sm text-sm"><p className="line-clamp-1">{c.topic}</p></TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.counsellor ? `${c.counsellor.firstName} ${c.counsellor.lastName}` : "—"}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">{c.followUpOn ? formatDate(c.followUpOn) : "—"}</TableCell>
                    <TableCell>
                      <CounsellingRowActions
                        session={{
                          id: c.id,
                          studentId: c.student.id,
                          counsellorId: c.counsellor ? (counsellors.find((s) => s.firstName === c.counsellor!.firstName && s.lastName === c.counsellor!.lastName)?.id ?? null) : null,
                          date: c.date,
                          type: c.type,
                          severity: c.severity,
                          topic: c.topic,
                          observation: c.observation,
                          recommendation: c.recommendation,
                          followUpOn: c.followUpOn,
                          isConfidential: c.isConfidential,
                        }}
                        students={students}
                        counsellors={counsellors}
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
