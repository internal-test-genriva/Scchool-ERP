import { notFound } from "next/navigation";
import { BookOpenIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { db } from "@/lib/db";
import { initials } from "@/lib/format";
import { listForSubject } from "@/server/student-subject/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { BulkAssignForm } from "./bulk-assign-form";
import { RemoveButton } from "./remove-button";

export const dynamic = "force-dynamic";

export default async function SubjectStudentsPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const subject = await db.subject.findUnique({ where: { id } });
  if (!subject) notFound();
  const [rows, allStudents] = await Promise.all([
    listForSubject(id),
    listAllStudentsBrief(),
  ]);

  return (
    <>
      <PageHeader
        title={subject.name}
        description={`${rows.length} student${rows.length === 1 ? "" : "s"} opted into ${subject.code}`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { href: "/admin/students/subjects", label: "Subjects" },
          { label: subject.name },
        ]}
        actions={
          <BulkAssignForm
            subjectId={subject.id}
            subjectName={subject.name}
            allStudents={allStudents}
            alreadyAssigned={new Set(rows.map((r) => r.student.id))}
          />
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={BookOpenIcon}
          title="No students opted yet"
          description={`Use Bulk assign to add students to ${subject.name}.`}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Student</TableHead>
                <TableHead>Roll</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const name = `${r.student.firstName} ${r.student.lastName}`;
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {r.student.photoUrl ? <AvatarImage src={r.student.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{r.student.admissionNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.student.rollNo ?? "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {r.isElective && <Badge variant="secondary" className="text-[10px]">Elective</Badge>}
                        {r.isOptional && <Badge variant="outline" className="text-[10px]">Optional</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <RemoveButton id={r.id} />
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
