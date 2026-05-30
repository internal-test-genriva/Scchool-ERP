"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  academicYearSchema,
  createAcademicYear,
  deleteAcademicYear,
  setActiveAcademicYear,
  updateAcademicYear,
} from "@/server/academic-year/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function fail(error: string): ActionResult {
  return { ok: false, error };
}

export async function createAcademicYearAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = academicYearSchema.safeParse({
    name: formData.get("name"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  });
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    await createAcademicYear(parsed.data);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to create");
  }
  revalidatePath("/admin/academic-years");
  return { ok: true };
}

export async function updateAcademicYearAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = academicYearSchema.safeParse({
    name: formData.get("name"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  });
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    await updateAcademicYear(id, parsed.data);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to update");
  }
  revalidatePath("/admin/academic-years");
  return { ok: true };
}

export async function setActiveAcademicYearAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await setActiveAcademicYear(id);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to set active");
  }
  revalidatePath("/admin/academic-years");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteAcademicYearAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteAcademicYear(id);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to delete");
  }
  revalidatePath("/admin/academic-years");
  return { ok: true };
}
