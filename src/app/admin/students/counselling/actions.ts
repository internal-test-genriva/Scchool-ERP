"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createSession, updateSession, deleteSession, counsellingCreateSchema,
} from "@/server/counselling/service";

export type Result = { ok: true } | { ok: false; error: string };

export async function createCounsellingAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = counsellingCreateSchema.safeParse({
    studentId: formData.get("studentId"),
    counsellorId: formData.get("counsellorId") || undefined,
    date: formData.get("date"),
    type: formData.get("type"),
    severity: formData.get("severity"),
    topic: formData.get("topic"),
    observation: formData.get("observation"),
    recommendation: formData.get("recommendation") || undefined,
    followUpOn: formData.get("followUpOn") || undefined,
    isConfidential: formData.get("isConfidential") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createSession(parsed.data);
    revalidatePath("/admin/students/counselling");
    revalidatePath(`/admin/students/${parsed.data.studentId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateCounsellingAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = counsellingCreateSchema.safeParse({
    studentId: formData.get("studentId"),
    counsellorId: formData.get("counsellorId") || undefined,
    date: formData.get("date"),
    type: formData.get("type"),
    severity: formData.get("severity"),
    topic: formData.get("topic"),
    observation: formData.get("observation"),
    recommendation: formData.get("recommendation") || undefined,
    followUpOn: formData.get("followUpOn") || undefined,
    isConfidential: formData.get("isConfidential") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateSession(id, parsed.data);
    revalidatePath("/admin/students/counselling");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteCounsellingAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteSession(id);
    revalidatePath("/admin/students/counselling");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
