import { DoorOpenIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { DateJump } from "@/components/date-jump";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listExitPasses } from "@/server/exit-pass/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { initials } from "@/lib/format";
import { ExitPassForm } from "./exit-form";
import { ExitRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { date?: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  PENDING: "outline",
  APPROVED: "default",
  ACTIVE: "default",
  RETURNED: "secondary",
  EXPIRED: "secondary",
  REJECTED: "destructive",
};

export default async function ExitPassPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const dateStr = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  const [rows, students] = await Promise.all([
    listExitPasses({ date }),
    listAllStudentsBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Exit pass"
        description="Short-term out-of-school passes — sick early go, doctor visit, family pickup. Approver and pickup contact captured."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Exit pass" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <DateJump defaultDate={dateStr} basePath="/admin/students/exit-pass" />
            <ExitPassForm students={students} defaultDate={dateStr} />
          </div>
        }
      />

      {rows.length === 0 ? (
        <EmptyState icon={DoorOpenIcon} title="No exit passes today" description="When a student needs to leave early, file an exit pass." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Student</TableHead>
                <TableHead>Out / Expected back / Actual</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const name = `${r.student.firstName} ${r.student.lastName}`;
                const enrol = r.student.enrollments[0];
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
                          <p className="text-xs text-muted-foreground">
                            {r.student.admissionNo}{enrol ? ` · ${enrol.section.class.name} ${enrol.section.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {r.outTime} → {r.expectedReturnTime ?? "—"} {r.actualReturnTime ? `(✓ ${r.actualReturnTime})` : ""}
                    </TableCell>
                    <TableCell className="max-w-sm text-sm text-muted-foreground"><p className="line-clamp-2">{r.reason}</p></TableCell>
                    <TableCell className="text-sm">
                      {r.pickupBy ?? "—"}
                      {r.pickupContact ? <p className="text-xs text-muted-foreground">{r.pickupContact}</p> : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <ExitRowActions id={r.id} status={r.status} />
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
