"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createExamPattern, updateExamPattern, deleteExamPattern, examPatternSchema,
} from "@/server/exam-pattern/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createPatternAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = examPatternSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await createExamPattern(parsed.data);
    revalidatePath("/admin/result/exam-pattern");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updatePatternAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = examPatternSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateExamPattern(id, parsed.data);
    revalidatePath("/admin/result/exam-pattern");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deletePatternAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteExamPattern(id);
    revalidatePath("/admin/result/exam-pattern");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
