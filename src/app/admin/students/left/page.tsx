import { UserMinusIcon, FileTextIcon, ClockIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { StatCard } from "@/components/stat-card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listLeftStudents, separationStats } from "@/server/student-separation/service";
import { initials, formatDate } from "@/lib/format";
import { SeparateForm } from "./separate-form";
import { LeftRowActions } from "./row-actions";
import { listAllStudentsBrief } from "@/server/student/service";

export const dynamic = "force-dynamic";

type Search = { q?: string };

export default async function LeftStudentsPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [rows, stats, allStudents] = await Promise.all([
    listLeftStudents(sp.q),
    separationStats(),
    listAllStudentsBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Left students"
        description="Students who left, transferred out, dropped out, or graduated. Track TC and fee clearance."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Left" },
        ]}
        actions={<SeparateForm students={allStudents} />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total left" value={stats.total} icon={UserMinusIcon} />
        <StatCard label="TC issued" value={stats.withTc} icon={FileTextIcon} />
        <StatCard label="Fee clearance pending" value={stats.pendingClearance} icon={ClockIcon} />
      </div>

      <SearchInput placeholder="Search left students" />

      {rows.length === 0 ? (
        <EmptyState
          icon={UserMinusIcon}
          title="No left students"
          description="When a student is separated, they will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>TC / Fees</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const name = `${r.firstName} ${r.lastName}`;
                const lastEnrol = r.enrollments[0];
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-8">
                          {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{r.admissionNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {lastEnrol ? `${lastEnrol.section.class.name} · ${lastEnrol.section.name}` : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{r.separationReason ?? "—"}</Badge>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {r.separationDate ? formatDate(r.separationDate) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.destinationSchool ?? "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={r.tcIssued ? "default" : "secondary"} className="text-[10px]">
                          {r.tcIssued ? "TC ✓" : "TC ✗"}
                        </Badge>
                        <Badge variant={r.feesCleared ? "default" : "secondary"} className="text-[10px]">
                          {r.feesCleared ? "Fees ✓" : "Fees ✗"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <LeftRowActions id={r.id} name={name} />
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
