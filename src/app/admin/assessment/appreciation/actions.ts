"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createAppreciation, updateAppreciation, deleteAppreciation, appreciationSchema,
} from "@/server/appreciation/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createAppreciationAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = appreciationSchema.safeParse({
    ...readForm(formData),
    isPublished: formData.get("isPublished") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const a = await createAppreciation(parsed.data);
    revalidatePath("/admin/assessment/appreciation");
    return { ok: true, id: a.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateAppreciationAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = appreciationSchema.safeParse({
    ...readForm(formData),
    isPublished: formData.get("isPublished") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateAppreciation(id, parsed.data);
    revalidatePath("/admin/assessment/appreciation");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteAppreciationAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteAppreciation(id);
    revalidatePath("/admin/assessment/appreciation");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
