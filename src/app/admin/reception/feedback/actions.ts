"use server";

import { revalidatePath } from "next/cache";
import type { FeedbackStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import {
  createFeedback, deleteFeedback, respondFeedback, setFeedbackStatus,
  feedbackCreateSchema, feedbackRespondSchema,
} from "@/server/feedback/service";

export type Result = { ok: true } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createFeedbackAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = feedbackCreateSchema.safeParse({
    ...readForm(formData),
    isAnonymous: formData.get("isAnonymous") === "true",
    rating: formData.get("rating") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createFeedback(parsed.data);
    revalidatePath("/admin/reception/feedback");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function respondFeedbackAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = feedbackRespondSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await respondFeedback(id, parsed.data);
    revalidatePath("/admin/reception/feedback");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setFeedbackStatusAction(id: string, status: FeedbackStatus): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await setFeedbackStatus(id, status);
    revalidatePath("/admin/reception/feedback");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteFeedbackAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteFeedback(id);
    revalidatePath("/admin/reception/feedback");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
