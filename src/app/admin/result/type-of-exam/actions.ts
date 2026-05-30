"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createTypeOfExam, updateTypeOfExam, deleteTypeOfExam, typeOfExamSchema,
} from "@/server/type-of-exam/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createTypeOfExamAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = typeOfExamSchema.safeParse({ ...readForm(formData), active: formData.get("active") === "true" });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createTypeOfExam(parsed.data);
    revalidatePath("/admin/result/type-of-exam");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateTypeOfExamAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = typeOfExamSchema.safeParse({ ...readForm(formData), active: formData.get("active") === "true" });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateTypeOfExam(id, parsed.data);
    revalidatePath("/admin/result/type-of-exam");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteTypeOfExamAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteTypeOfExam(id);
    revalidatePath("/admin/result/type-of-exam");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
