import { ClipboardListIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import {
  getSectionSummary,
  listAllSectionsActiveYear,
} from "@/server/attendance/service";
import { AttendanceFilters } from "./filters";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string; from?: string; to?: string };

function toISO(d: Date) {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export default async function AdminAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const [activeYear, sections] = await Promise.all([
    getActiveAcademicYear(),
    listAllSectionsActiveYear(),
  ]);

  if (!activeYear) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Attendance"
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Attendance" }]}
        />
        <EmptyState
          icon={ClipboardListIcon}
          title="No active academic year"
          description="Set an active year before viewing reports."
        />
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Attendance"
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Attendance" }]}
        />
        <EmptyState
          icon={ClipboardListIcon}
          title="No sections in this year"
          description="Add sections to your classes first."
        />
      </div>
    );
  }

  const today = new Date();
  const monthAgo = new Date(today);
  monthAgo.setDate(today.getDate() - 30);

  const validFrom =
    sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : toISO(monthAgo);
  const validTo = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : toISO(today);
  const sectionId =
    sp.sectionId && sections.some((s) => s.id === sp.sectionId)
      ? sp.sectionId
      : sections[0]!.id;

  const section = sections.find((s) => s.id === sectionId)!;
  const rows = await getSectionSummary(
    sectionId,
    new Date(`${validFrom}T00:00:00.000Z`),
    new Date(`${validTo}T00:00:00.000Z`),
  );

  // Defaulters first
  rows.sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101));
  const defaulters = rows.filter((r) => r.percent !== null && r.percent < 75);
  const valid = rows.filter((r) => r.percent !== null);
  const avg =
    valid.length === 0
      ? null
      : valid.reduce((s, r) => s + (r.percent ?? 0), 0) / valid.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description={`${section.label} · ${validFrom} → ${validTo}`}
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Attendance" }]}
      />

      <AttendanceFilters
        sections={sections}
        defaultSectionId={sectionId}
        defaultFrom={validFrom}
        defaultTo={validTo}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Students
            </p>
            <p className="mt-1 text-2xl font-semibold">{rows.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Defaulters (&lt; 75%)
            </p>
            <p className="mt-1 text-2xl font-semibold text-rose-600">
              {defaulters.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Section average
            </p>
            <p className="mt-1 text-2xl font-semibold">
              {avg === null ? "—" : `${avg.toFixed(1)}%`}
            </p>
          </CardContent>
        </Card>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No students in this section"
          description="Try a different section."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Student</TableHead>
                <TableHead>Roll</TableHead>
                <TableHead className="text-right">P</TableHead>
                <TableHead className="text-right">A</TableHead>
                <TableHead className="text-right">L</TableHead>
                <TableHead className="text-right">E</TableHead>
                <TableHead className="text-right">Marked</TableHead>
                <TableHead className="text-right">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const pct = r.percent;
                const variant: "default" | "secondary" | "destructive" =
                  pct === null
                    ? "secondary"
                    : pct < 75
                      ? "destructive"
                      : "default";
                return (
                  <TableRow key={r.studentId}>
                    <TableCell>
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {r.admissionNo}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.rollNo ?? "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.present}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.absent}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.late}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.excused}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.marked}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={variant}>
                        {pct === null ? "—" : `${pct}%`}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
