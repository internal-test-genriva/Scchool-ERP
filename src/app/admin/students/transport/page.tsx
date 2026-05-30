import Link from "next/link";
import { BusIcon, RouteIcon, MapPinIcon, UsersIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listVehicles, listRoutes, transportStats } from "@/server/transport/service";
import { db } from "@/lib/db";
import { VehicleForm } from "./vehicle-form";
import { RouteForm } from "./route-form";
import { VehicleRowActions } from "./vehicle-row-actions";

export const dynamic = "force-dynamic";

export default async function TransportPage() {
  const [vehicles, routes, stats, drivers] = await Promise.all([
    listVehicles(),
    listRoutes(),
    transportStats(),
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true, firstName: true, lastName: true, designation: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Transportation"
        description="Vehicles, routes and stops. Assign students to stops and track monthly fare."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Transport" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <RouteForm vehicles={vehicles} trigger={<Button variant="outline"><PlusIcon className="size-4" />New route</Button>} />
            <VehicleForm drivers={drivers} trigger={<Button><PlusIcon className="size-4" />New vehicle</Button>} />
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Vehicles" value={stats.vehicles} icon={BusIcon} />
        <StatCard label="Routes" value={stats.routes} icon={RouteIcon} />
        <StatCard label="Stops" value={stats.stops} icon={MapPinIcon} />
        <StatCard label="Students using transport" value={stats.transports} icon={UsersIcon} />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Vehicles</h2>
        </div>
        {vehicles.length === 0 ? (
          <EmptyState icon={BusIcon} title="No vehicles yet" description="Add the school bus / van fleet to get started." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Number</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Routes</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-sm">{v.number}</TableCell>
                    <TableCell><Badge variant="secondary">{v.type}</Badge></TableCell>
                    <TableCell className="tabular-nums">{v.capacity}</TableCell>
                    <TableCell className="text-sm">
                      {v.driver ? `${v.driver.firstName} ${v.driver.lastName}` : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {v.routes.map((r) => r.name).join(", ") || "—"}
                    </TableCell>
                    <TableCell>
                      {v.status === "ACTIVE" ? (
                        <Badge>Active</Badge>
                      ) : v.status === "MAINTENANCE" ? (
                        <Badge variant="outline">Maintenance</Badge>
                      ) : (
                        <Badge variant="secondary">Retired</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <VehicleRowActions
                        vehicle={{
                          id: v.id,
                          number: v.number,
                          name: v.name,
                          type: v.type,
                          capacity: v.capacity,
                          model: v.model,
                          make: v.make,
                          yearOfManufacture: v.yearOfManufacture,
                          insuranceExpiry: v.insuranceExpiry,
                          fitnessExpiry: v.fitnessExpiry,
                          pucExpiry: v.pucExpiry,
                          driverId: v.driver?.id ?? null,
                          conductorId: v.conductor?.id ?? null,
                          status: v.status,
                          notes: null,
                        }}
                        drivers={drivers}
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
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Routes</h2>
        </div>
        {routes.length === 0 ? (
          <EmptyState icon={RouteIcon} title="No routes yet" description="Define routes with stops, pickup/drop times and fare." />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {routes.map((r) => (
              <Link key={r.id} href={`/admin/students/transport/routes/${r.id}`}>
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold">{r.name}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{r.code}</p>
                      </div>
                      <Badge variant={r.active ? "default" : "secondary"}>
                        {r.active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {r.stops.length} stop{r.stops.length === 1 ? "" : "s"} · {r._count.transports} student{r._count.transports === 1 ? "" : "s"}
                    </p>
                    <p className="text-xs">
                      {r.vehicle ? <>🚌 {r.vehicle.number}</> : <span className="text-muted-foreground">No vehicle assigned</span>}
                    </p>
                    {r.startTime ? (
                      <p className="text-xs tabular-nums">Morning {r.startTime} → {r.endTime}</p>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
