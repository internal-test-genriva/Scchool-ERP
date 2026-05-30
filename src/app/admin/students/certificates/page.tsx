import Link from "next/link";
import { FileBadgeIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listCertificates } from "@/server/student-certificate/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { formatDate } from "@/lib/format";
import { CertificateForm } from "./certificate-form";

export const dynamic = "force-dynamic";

export default async function CertificatesPage() {
  const [rows, students] = await Promise.all([
    listCertificates(),
    listAllStudentsBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Issue Bonafide, Transfer, Character certificates with school template. Serialised and audited."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Certificates" },
        ]}
        actions={<CertificateForm students={students} />}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={FileBadgeIcon}
          title="No certificates issued yet"
          description="Click New certificate to draft and issue one."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Serial</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-xs">{c.serialNo}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{c.student.firstName} {c.student.lastName}</p>
                    <p className="text-xs text-muted-foreground">{c.student.admissionNo}</p>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{c.kind}</Badge></TableCell>
                  <TableCell className="text-sm tabular-nums">{formatDate(c.issueDate)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{c.purpose ?? "—"}</TableCell>
                  <TableCell>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/admin/students/certificates/${c.id}`} target="_blank">View</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
