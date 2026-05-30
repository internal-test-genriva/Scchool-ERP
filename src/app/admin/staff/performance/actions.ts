"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createReview,
  deleteReview,
  reviewSchema,
} from "@/server/performance/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createReviewAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = reviewSchema.safeParse({
    staffId: formData.get("staffId"),
    reviewerId: formData.get("reviewerId") ?? "",
    period: formData.get("period"),
    rating: formData.get("rating"),
    strengths: formData.get("strengths"),
    improvements: formData.get("improvements"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createReview(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create" };
  }
  revalidatePath("/admin/staff/performance");
  revalidatePath(`/admin/staff/${parsed.data.staffId}`);
  return { ok: true };
}

export async function deleteReviewAction(id: string, staffId?: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteReview(id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete" };
  }
  revalidatePath("/admin/staff/performance");
  if (staffId) revalidatePath(`/admin/staff/${staffId}`);
  return { ok: true };
}
