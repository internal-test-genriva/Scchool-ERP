import { ArrowRightLeftIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listTransfers } from "@/server/student-transfer/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { formatDate, initials } from "@/lib/format";
import { TransferForm } from "./transfer-form";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  SECTION_CHANGE: "Section change",
  CLASS_CHANGE: "Class change",
  YEAR_PROMOTION: "Year promotion",
  EXTERNAL_TRANSFER: "Transferred out",
};

export default async function TransferPage() {
  const activeYear = await getActiveAcademicYear();
  const [transfers, students, sections] = await Promise.all([
    listTransfers(),
    listAllStudentsBrief(),
    activeYear ? listSectionsBriefForYear(activeYear.id) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        title="Student transfer"
        description="Move students between sections / classes, promote to next year, or transfer out of school. Every action is logged."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Transfer" },
        ]}
        actions={<TransferForm students={students} sections={sections} />}
      />

      {transfers.length === 0 ? (
        <EmptyState
          icon={ArrowRightLeftIcon}
          title="No transfers recorded yet"
          description="Use the New transfer button to move a student between sections / classes."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Student</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.map((t) => {
                const name = `${t.student.firstName} ${t.student.lastName}`;
                return (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{t.student.admissionNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="secondary">{KIND_LABEL[t.kind] ?? t.kind}</Badge></TableCell>
                    <TableCell className="text-sm">{t.fromClass ?? "—"}</TableCell>
                    <TableCell className="text-sm">{t.toClass ?? "—"}</TableCell>
                    <TableCell className="text-sm tabular-nums">{formatDate(t.effectiveDate)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{t.reason ?? "—"}</TableCell>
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
