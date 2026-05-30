"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createVehicle,
  updateVehicle,
  deleteVehicle,
  vehicleCreateSchema,
  createRoute,
  updateRoute,
  deleteRoute,
  routeCreateSchema,
  createStop,
  updateStop,
  deleteStop,
  stopCreateSchema,
  assignStudentToRoute,
  unassignStudentTransport,
  studentTransportSchema,
} from "@/server/transport/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

// ─── Vehicle ─────────────────────────────────────────────────────────────

export async function createVehicleAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = vehicleCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const v = await createVehicle(parsed.data);
    revalidatePath("/admin/students/transport");
    return { ok: true, id: v.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateVehicleAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = vehicleCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateVehicle(id, parsed.data);
    revalidatePath("/admin/students/transport");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteVehicleAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteVehicle(id);
    revalidatePath("/admin/students/transport");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

// ─── Route ───────────────────────────────────────────────────────────────

export async function createRouteAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = routeCreateSchema.safeParse({
    ...readForm(formData),
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createRoute(parsed.data);
    revalidatePath("/admin/students/transport");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateRouteAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = routeCreateSchema.safeParse({
    ...readForm(formData),
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateRoute(id, parsed.data);
    revalidatePath("/admin/students/transport");
    revalidatePath(`/admin/students/transport/routes/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteRouteAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteRoute(id);
    revalidatePath("/admin/students/transport");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

// ─── Stop ────────────────────────────────────────────────────────────────

export async function createStopAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = stopCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const s = await createStop(parsed.data);
    revalidatePath(`/admin/students/transport/routes/${parsed.data.routeId}`);
    return { ok: true, id: s.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateStopAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = stopCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateStop(id, parsed.data);
    revalidatePath(`/admin/students/transport/routes/${parsed.data.routeId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteStopAction(id: string, routeId: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteStop(id);
    revalidatePath(`/admin/students/transport/routes/${routeId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

// ─── Student transport assignment ────────────────────────────────────────

export async function assignStudentAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = studentTransportSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await assignStudentToRoute(parsed.data);
    revalidatePath("/admin/students/transport");
    revalidatePath(`/admin/students/transport/routes/${parsed.data.routeId}`);
    revalidatePath(`/admin/students/${parsed.data.studentId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function unassignStudentAction(id: string, routeId?: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await unassignStudentTransport(id);
    revalidatePath("/admin/students/transport");
    if (routeId) revalidatePath(`/admin/students/transport/routes/${routeId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
