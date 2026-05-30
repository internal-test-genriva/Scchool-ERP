import { z } from "zod";
import type { VehicleStatus, VehicleType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const vehicleTypes = ["BUS", "VAN", "AUTO", "TEMPO", "OTHER"] as const;
export const vehicleStatuses = ["ACTIVE", "MAINTENANCE", "RETIRED"] as const;

// ─── Vehicle ─────────────────────────────────────────────────────────────

export const vehicleCreateSchema = z.object({
  number: z.string().min(1).max(40),
  name: z.string().max(80).optional().nullable(),
  type: z.enum(vehicleTypes),
  capacity: z.coerce.number().int().min(1).max(200).default(40),
  model: z.string().max(80).optional().nullable(),
  make: z.string().max(80).optional().nullable(),
  yearOfManufacture: z.coerce.number().int().min(1980).max(2100).optional().nullable(),
  insuranceExpiry: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  fitnessExpiry:   z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  pucExpiry:       z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  driverId: z.string().optional().nullable(),
  conductorId: z.string().optional().nullable(),
  status: z.enum(vehicleStatuses).default("ACTIVE"),
  notes: z.string().max(500).optional().nullable(),
});

export type VehicleCreateInput = z.infer<typeof vehicleCreateSchema>;

export async function listVehicles(q?: string) {
  const where: Prisma.VehicleWhereInput = {};
  if (q) {
    where.OR = [
      { number: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { model: { contains: q, mode: "insensitive" } },
    ];
  }
  return db.vehicle.findMany({
    where,
    include: {
      driver: { select: { id: true, firstName: true, lastName: true } },
      conductor: { select: { id: true, firstName: true, lastName: true } },
      routes: { select: { id: true, name: true } },
    },
    orderBy: { number: "asc" },
  });
}

export async function getVehicle(id: string) {
  return db.vehicle.findUnique({
    where: { id },
    include: {
      driver: true,
      conductor: true,
      routes: { include: { stops: { orderBy: { sequence: "asc" } } } },
    },
  });
}

export async function createVehicle(input: VehicleCreateInput) {
  const created = await db.vehicle.create({
    data: {
      number: input.number.toUpperCase(),
      name: input.name ?? null,
      type: input.type as VehicleType,
      capacity: input.capacity,
      model: input.model ?? null,
      make: input.make ?? null,
      yearOfManufacture: input.yearOfManufacture ?? null,
      insuranceExpiry: input.insuranceExpiry ?? null,
      fitnessExpiry: input.fitnessExpiry ?? null,
      pucExpiry: input.pucExpiry ?? null,
      driverId: input.driverId ?? null,
      conductorId: input.conductorId ?? null,
      status: input.status as VehicleStatus,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "vehicle.create",
    entity: "Vehicle",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateVehicle(id: string, input: VehicleCreateInput) {
  const before = await db.vehicle.findUnique({ where: { id } });
  if (!before) throw new Error("Vehicle not found");
  const updated = await db.vehicle.update({
    where: { id },
    data: {
      number: input.number.toUpperCase(),
      name: input.name ?? null,
      type: input.type as VehicleType,
      capacity: input.capacity,
      model: input.model ?? null,
      make: input.make ?? null,
      yearOfManufacture: input.yearOfManufacture ?? null,
      insuranceExpiry: input.insuranceExpiry ?? null,
      fitnessExpiry: input.fitnessExpiry ?? null,
      pucExpiry: input.pucExpiry ?? null,
      driverId: input.driverId ?? null,
      conductorId: input.conductorId ?? null,
      status: input.status as VehicleStatus,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "vehicle.update",
    entity: "Vehicle",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteVehicle(id: string) {
  const before = await db.vehicle.findUnique({ where: { id } });
  if (!before) return;
  await db.vehicle.delete({ where: { id } });
  await recordAudit({
    action: "vehicle.delete",
    entity: "Vehicle",
    entityId: id,
    before,
  });
}

// ─── Route + Stops ───────────────────────────────────────────────────────

export const routeCreateSchema = z.object({
  name: z.string().min(1).max(80),
  code: z.string().min(1).max(20),
  vehicleId: z.string().optional().nullable(),
  startTime: z.string().max(10).optional().nullable(),
  endTime: z.string().max(10).optional().nullable(),
  returnStartTime: z.string().max(10).optional().nullable(),
  returnEndTime: z.string().max(10).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  active: z.boolean().default(true),
});

export type RouteCreateInput = z.infer<typeof routeCreateSchema>;

export async function listRoutes() {
  return db.route.findMany({
    include: {
      vehicle: true,
      stops: { orderBy: { sequence: "asc" } },
      _count: { select: { transports: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getRoute(id: string) {
  return db.route.findUnique({
    where: { id },
    include: {
      vehicle: { include: { driver: true, conductor: true } },
      stops: {
        orderBy: { sequence: "asc" },
        include: { _count: { select: { transports: true } } },
      },
      transports: {
        include: {
          stop: true,
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              admissionNo: true,
              rollNo: true,
              photoUrl: true,
              enrollments: {
                include: { section: { include: { class: true } } },
                take: 1,
                orderBy: { createdAt: "desc" },
              },
            },
          },
        },
        where: { OR: [{ toDate: null }, { toDate: { gte: new Date() } }] },
      },
    },
  });
}

export async function createRoute(input: RouteCreateInput) {
  const created = await db.route.create({
    data: {
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      vehicleId: input.vehicleId ?? null,
      startTime: input.startTime ?? null,
      endTime: input.endTime ?? null,
      returnStartTime: input.returnStartTime ?? null,
      returnEndTime: input.returnEndTime ?? null,
      notes: input.notes ?? null,
      active: input.active,
    },
  });
  await recordAudit({
    action: "route.create",
    entity: "Route",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateRoute(id: string, input: RouteCreateInput) {
  const before = await db.route.findUnique({ where: { id } });
  if (!before) throw new Error("Route not found");
  const updated = await db.route.update({
    where: { id },
    data: {
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      vehicleId: input.vehicleId ?? null,
      startTime: input.startTime ?? null,
      endTime: input.endTime ?? null,
      returnStartTime: input.returnStartTime ?? null,
      returnEndTime: input.returnEndTime ?? null,
      notes: input.notes ?? null,
      active: input.active,
    },
  });
  await recordAudit({
    action: "route.update",
    entity: "Route",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteRoute(id: string) {
  const before = await db.route.findUnique({ where: { id } });
  if (!before) return;
  await db.route.delete({ where: { id } });
  await recordAudit({
    action: "route.delete",
    entity: "Route",
    entityId: id,
    before,
  });
}

// ─── Stops ───────────────────────────────────────────────────────────────

export const stopCreateSchema = z.object({
  routeId: z.string().min(1),
  name: z.string().min(1).max(80),
  sequence: z.coerce.number().int().min(1).max(200).default(1),
  pickupTime: z.string().max(10).optional().nullable(),
  dropTime: z.string().max(10).optional().nullable(),
  fareRupees: z.coerce.number().min(0).max(100000).default(0),
  landmark: z.string().max(200).optional().nullable(),
});

export type StopCreateInput = z.infer<typeof stopCreateSchema>;

export async function createStop(input: StopCreateInput) {
  const created = await db.routeStop.create({
    data: {
      routeId: input.routeId,
      name: input.name.trim(),
      sequence: input.sequence,
      pickupTime: input.pickupTime ?? null,
      dropTime: input.dropTime ?? null,
      farePaise: Math.round(input.fareRupees * 100),
      landmark: input.landmark ?? null,
    },
  });
  await recordAudit({
    action: "route_stop.create",
    entity: "RouteStop",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateStop(id: string, input: StopCreateInput) {
  const before = await db.routeStop.findUnique({ where: { id } });
  if (!before) throw new Error("Stop not found");
  const updated = await db.routeStop.update({
    where: { id },
    data: {
      name: input.name.trim(),
      sequence: input.sequence,
      pickupTime: input.pickupTime ?? null,
      dropTime: input.dropTime ?? null,
      farePaise: Math.round(input.fareRupees * 100),
      landmark: input.landmark ?? null,
    },
  });
  await recordAudit({
    action: "route_stop.update",
    entity: "RouteStop",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteStop(id: string) {
  const before = await db.routeStop.findUnique({ where: { id } });
  if (!before) return;
  await db.routeStop.delete({ where: { id } });
  await recordAudit({
    action: "route_stop.delete",
    entity: "RouteStop",
    entityId: id,
    before,
  });
}

// ─── Student-route assignment ────────────────────────────────────────────

export const studentTransportSchema = z.object({
  studentId: z.string().min(1),
  routeId: z.string().min(1),
  stopId: z.string().min(1),
  fromDate: z.string().min(1),
  toDate: z.string().optional().nullable(),
  monthlyFareRupees: z.coerce.number().min(0).max(1_000_000).default(0),
  notes: z.string().max(500).optional().nullable(),
});

export type StudentTransportInput = z.infer<typeof studentTransportSchema>;

export async function listTransportForStudent(studentId: string) {
  return db.studentTransport.findMany({
    where: { studentId },
    include: { route: true, stop: true },
    orderBy: { fromDate: "desc" },
  });
}

export async function assignStudentToRoute(input: StudentTransportInput) {
  const created = await db.studentTransport.create({
    data: {
      studentId: input.studentId,
      routeId: input.routeId,
      stopId: input.stopId,
      fromDate: new Date(`${input.fromDate}T00:00:00.000Z`),
      toDate: input.toDate ? new Date(`${input.toDate}T00:00:00.000Z`) : null,
      monthlyFarePaise: Math.round(input.monthlyFareRupees * 100),
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "student_transport.assign",
    entity: "StudentTransport",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function unassignStudentTransport(id: string) {
  const before = await db.studentTransport.findUnique({ where: { id } });
  if (!before) return;
  await db.studentTransport.update({
    where: { id },
    data: { toDate: new Date() },
  });
  await recordAudit({
    action: "student_transport.unassign",
    entity: "StudentTransport",
    entityId: id,
    before,
  });
}

export async function transportStats() {
  const [vehicles, routes, stops, transports] = await Promise.all([
    db.vehicle.count(),
    db.route.count(),
    db.routeStop.count(),
    db.studentTransport.count({ where: { OR: [{ toDate: null }, { toDate: { gte: new Date() } }] } }),
  ]);
  return { vehicles, routes, stops, transports };
}
