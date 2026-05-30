import { MegaphoneIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listRecentCommunications } from "@/server/student-communication/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear, type SectionBrief } from "@/server/class-section/service";
import { listClassesWithCounts } from "@/server/class-section/service";
import { formatDateTime } from "@/lib/format";
import { CommunicationForm } from "./communication-form";

export const dynamic = "force-dynamic";

export default async function CommunicationPage() {
  const activeYear = await getActiveAcademicYear();
  const [rows, sections, classes] = await Promise.all([
    listRecentCommunications(),
    activeYear ? listSectionsBriefForYear(activeYear.id) : Promise.resolve([] as SectionBrief[]),
    listClassesWithCounts(),
  ]);

  return (
    <>
      <PageHeader
        title="Student communication"
        description="Send notices to students, parents, or a whole section/class. Tracked per recipient."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Communicate" },
        ]}
        actions={<CommunicationForm sections={sections} classes={classes.map((c) => ({ id: c.id, name: c.name }))} />}
      />

      {rows.length === 0 ? (
        <EmptyState icon={MegaphoneIcon} title="No messages yet" description="Send your first announcement." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Sent</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Recipients</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((n) => (
                <TableRow key={n.id}>
                  <TableCell className="text-sm tabular-nums">{formatDateTime(n.createdAt)}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{n.subject}</p>
                    <p className="line-clamp-1 text-xs text-muted-foreground">{n.body}</p>
                  </TableCell>
                  <TableCell><Badge variant="secondary" className="text-[10px]">{n.channel}</Badge></TableCell>
                  <TableCell className="tabular-nums">{n._count.recipients}</TableCell>
                  <TableCell>
                    {n.status === "SENT" ? <Badge>Sent</Badge> : n.status === "FAILED" ? <Badge variant="destructive">Failed</Badge> : <Badge variant="outline">Pending</Badge>}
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
