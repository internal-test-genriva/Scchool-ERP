"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createComponent, updateComponent, deleteComponent, componentCreateSchema,
} from "@/server/salary-component/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createComponentAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = componentCreateSchema.safeParse({
    ...readForm(formData),
    taxable: formData.get("taxable") !== "false",
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const c = await createComponent(parsed.data);
    revalidatePath("/admin/payroll/components");
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateComponentAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = componentCreateSchema.safeParse({
    ...readForm(formData),
    taxable: formData.get("taxable") !== "false",
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateComponent(id, parsed.data);
    revalidatePath("/admin/payroll/components");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteComponentAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteComponent(id);
    revalidatePath("/admin/payroll/components");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
