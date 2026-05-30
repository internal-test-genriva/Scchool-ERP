"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createRemark, updateRemark, deleteRemark, remarkSchema,
} from "@/server/remark/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createRemarkAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = remarkSchema.safeParse({
    ...readForm(formData),
    isPrivate: formData.get("isPrivate") === "true",
    parentNotified: formData.get("parentNotified") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createRemark(parsed.data);
    revalidatePath("/admin/assessment/remark");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateRemarkAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = remarkSchema.safeParse({
    ...readForm(formData),
    isPrivate: formData.get("isPrivate") === "true",
    parentNotified: formData.get("parentNotified") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateRemark(id, parsed.data);
    revalidatePath("/admin/assessment/remark");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteRemarkAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteRemark(id);
    revalidatePath("/admin/assessment/remark");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
