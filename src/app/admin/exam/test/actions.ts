"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createTest, updateTest, deleteTest, testSchema,
  addQuestionsToTest, removeQuestionFromTest,
} from "@/server/test/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createTestAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = testSchema.safeParse({
    ...readForm(formData),
    randomizeOrder: formData.get("randomizeOrder") === "true",
    showResults: formData.get("showResults") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const t = await createTest(parsed.data);
    revalidatePath("/admin/exam/test");
    return { ok: true, id: t.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateTestAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = testSchema.safeParse({
    ...readForm(formData),
    randomizeOrder: formData.get("randomizeOrder") === "true",
    showResults: formData.get("showResults") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateTest(id, parsed.data);
    revalidatePath("/admin/exam/test");
    revalidatePath(`/admin/exam/test/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteTestAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteTest(id);
    revalidatePath("/admin/exam/test");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addQuestionsAction(
  testId: string, questionIds: string[],
): Promise<Result & { added?: number }> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    const r = await addQuestionsToTest(testId, questionIds);
    revalidatePath(`/admin/exam/test/${testId}`);
    return { ok: true, added: r.added };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function removeQuestionAction(
  testId: string, questionId: string,
): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await removeQuestionFromTest(testId, questionId);
    revalidatePath(`/admin/exam/test/${testId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
