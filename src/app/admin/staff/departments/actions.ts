"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  createDepartment,
  deleteDepartment,
  departmentSchema,
  updateDepartment,
} from "@/server/department/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function parse(formData: FormData) {
  const code = String(formData.get("code") ?? "").toUpperCase();
  return departmentSchema.safeParse({
    name: formData.get("name"),
    code,
    description: formData.get("description"),
    headId: formData.get("headId") ?? "",
  });
}

export async function createDepartmentAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createDepartment(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create" };
  }
  invalidate(["departments:list", "departments", "staff:list"]);
  revalidatePath("/admin/staff/departments");
  revalidatePath("/admin/staff");
  return { ok: true };
}

export async function updateDepartmentAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parse(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateDepartment(id, parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update" };
  }
  invalidate(["departments:list", "departments", "staff:list"]);
  revalidatePath("/admin/staff/departments");
  revalidatePath("/admin/staff");
  return { ok: true };
}

export async function deleteDepartmentAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteDepartment(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete" };
  }
  invalidate(["departments:list", "departments", "staff:list"]);
  revalidatePath("/admin/staff/departments");
  revalidatePath("/admin/staff");
  return { ok: true };
}
