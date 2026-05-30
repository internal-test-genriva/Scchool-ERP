import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPinIcon, PlusIcon, UsersIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getRoute, listVehicles } from "@/server/transport/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { formatINR, initials, formatDate } from "@/lib/format";
import { StopForm } from "./stop-form";
import { StopRowActions } from "./stop-row-actions";
import { AssignStudentForm } from "./assign-student-form";
import { UnassignButton } from "./unassign-button";
import { RouteForm } from "../../route-form";

export const dynamic = "force-dynamic";

export default async function RouteDetailPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [route, vehicles, allStudents] = await Promise.all([
    getRoute(id),
    listVehicles(),
    listAllStudentsBrief(),
  ]);
  if (!route) notFound();

  return (
    <>
      <PageHeader
        title={route.name}
        description={
          route.vehicle
            ? `🚌 ${route.vehicle.number}${route.vehicle.driver ? ` · Driver: ${route.vehicle.driver.firstName} ${route.vehicle.driver.lastName}` : ""}`
            : "No vehicle assigned"
        }
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { href: "/admin/students/transport", label: "Transport" },
          { label: route.name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <AssignStudentForm
              routeId={route.id}
              stops={route.stops.map((s) => ({ id: s.id, name: s.name, farePaise: s.farePaise }))}
              students={allStudents}
              trigger={<Button variant="outline"><UsersIcon className="size-4" />Assign student</Button>}
            />
            <StopForm routeId={route.id} trigger={<Button><PlusIcon className="size-4" />Add stop</Button>} />
            <RouteForm
              route={{
                id: route.id,
                name: route.name,
                code: route.code,
                vehicleId: route.vehicle?.id ?? null,
                startTime: route.startTime,
                endTime: route.endTime,
                returnStartTime: route.returnStartTime,
                returnEndTime: route.returnEndTime,
                notes: route.notes,
                active: route.active,
              }}
              vehicles={vehicles}
              trigger={<Button variant="outline">Edit route</Button>}
            />
          </div>
        }
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Stops ({route.stops.length})</h2>
        {route.stops.length === 0 ? (
          <EmptyState icon={MapPinIcon} title="No stops yet" description="Add stops with pickup time and fare." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>#</TableHead>
                  <TableHead>Stop</TableHead>
                  <TableHead>Pickup</TableHead>
                  <TableHead>Drop</TableHead>
                  <TableHead className="text-right">Fare</TableHead>
                  <TableHead className="text-right">Students</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {route.stops.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="tabular-nums">{s.sequence}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{s.name}</p>
                      {s.landmark ? <p className="text-xs text-muted-foreground">{s.landmark}</p> : null}
                    </TableCell>
                    <TableCell className="tabular-nums">{s.pickupTime ?? "—"}</TableCell>
                    <TableCell className="tabular-nums">{s.dropTime ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(s.farePaise)}/mo</TableCell>
                    <TableCell className="text-right tabular-nums">{s._count.transports}</TableCell>
                    <TableCell>
                      <StopRowActions
                        stop={{
                          id: s.id,
                          routeId: route.id,
                          name: s.name,
                          sequence: s.sequence,
                          pickupTime: s.pickupTime,
                          dropTime: s.dropTime,
                          fareRupees: s.farePaise / 100,
                          landmark: s.landmark,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Students on this route ({route.transports.length})</h2>
        {route.transports.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No students assigned yet" description="Click Assign student to map a child to a stop." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Stop</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead className="text-right">Monthly fare</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {route.transports.map((t) => {
                  const name = `${t.student.firstName} ${t.student.lastName}`;
                  const enrol = t.student.enrollments[0];
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <Link href={`/admin/students/${t.student.id}`} className="flex items-center gap-2 hover:underline">
                          <Avatar className="size-7">
                            {t.student.photoUrl ? <AvatarImage src={t.student.photoUrl} alt={name} /> : null}
                            <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{name}</p>
                            <p className="text-xs text-muted-foreground">{t.student.admissionNo}</p>
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm">
                        {enrol ? `${enrol.section.class.name} · ${enrol.section.name}` : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono text-[10px]">{t.stop.name}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(t.fromDate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(t.monthlyFarePaise)}</TableCell>
                      <TableCell>
                        <UnassignButton id={t.id} routeId={route.id} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}
