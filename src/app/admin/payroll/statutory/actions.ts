"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createStatutory, updateStatutory, deleteStatutory, statutoryCreateSchema,
} from "@/server/statutory-deduction/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createStatutoryAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = statutoryCreateSchema.safeParse({
    ...readForm(formData),
    active: formData.get("active") !== "false",
    ceilingRupees: formData.get("ceilingRupees") || undefined,
    thresholdRupees: formData.get("thresholdRupees") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const s = await createStatutory(parsed.data);
    revalidatePath("/admin/payroll/statutory");
    return { ok: true, id: s.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateStatutoryAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = statutoryCreateSchema.safeParse({
    ...readForm(formData),
    active: formData.get("active") !== "false",
    ceilingRupees: formData.get("ceilingRupees") || undefined,
    thresholdRupees: formData.get("thresholdRupees") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateStatutory(id, parsed.data);
    revalidatePath("/admin/payroll/statutory");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteStatutoryAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteStatutory(id);
    revalidatePath("/admin/payroll/statutory");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
