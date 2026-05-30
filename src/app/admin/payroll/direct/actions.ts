"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createDirectPayment, deleteDirectPayment, directPaymentSchema,
} from "@/server/direct-payment/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createDirectPaymentAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = directPaymentSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const p = await createDirectPayment(parsed.data);
    revalidatePath("/admin/payroll/direct");
    revalidatePath("/admin/payroll");
    return { ok: true, id: p.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteDirectPaymentAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteDirectPayment(id);
    revalidatePath("/admin/payroll/direct");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
