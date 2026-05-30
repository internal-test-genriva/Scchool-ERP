import { LogInIcon, LogOutIcon, FingerprintIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listPunchesForDate } from "@/server/punch/service";
import { initials } from "@/lib/format";
import { DateJump } from "@/components/date-jump";

export const dynamic = "force-dynamic";

type Search = { date?: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

function fmtTime(d: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

export default async function PunchesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();
  const punches = await listPunchesForDate(new Date(`${date}T00:00:00.000Z`));

  return (
    <>
      <PageHeader
        title="Punch in/out log"
        description={`All punches on ${date}. First IN auto-marks attendance with late-mark from the assigned shift.`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Punches" },
        ]}
        actions={<DateJump defaultDate={date} basePath="/admin/staff/punches" />}
      />

      {punches.length === 0 ? (
        <EmptyState
          icon={FingerprintIcon}
          title={`No punches on ${date}`}
          description="Staff punch in/out from the Teacher portal. Each punch records timestamp + IP."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {punches.map((p) => {
                const name = `${p.staff.firstName} ${p.staff.lastName}`;
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {p.staff.photoUrl ? <AvatarImage src={p.staff.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{p.staff.employeeNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {p.type === "IN" ? (
                        <Badge className="gap-1"><LogInIcon className="size-3" />IN</Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1"><LogOutIcon className="size-3" />OUT</Badge>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">{fmtTime(p.timestamp)}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.ip ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.notes ?? "—"}</TableCell>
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
