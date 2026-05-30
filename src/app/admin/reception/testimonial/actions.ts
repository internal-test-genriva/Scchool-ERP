"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createTestimonial, updateTestimonial, deleteTestimonial,
  toggleFeatured, togglePublished, testimonialCreateSchema,
} from "@/server/testimonial/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createTestimonialAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = testimonialCreateSchema.safeParse({
    ...readForm(formData),
    featured: formData.get("featured") === "true",
    published: formData.get("published") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const t = await createTestimonial(parsed.data);
    revalidatePath("/admin/reception/testimonial");
    return { ok: true, id: t.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateTestimonialAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = testimonialCreateSchema.safeParse({
    ...readForm(formData),
    featured: formData.get("featured") === "true",
    published: formData.get("published") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateTestimonial(id, parsed.data);
    revalidatePath("/admin/reception/testimonial");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function toggleFeaturedAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await toggleFeatured(id);
    revalidatePath("/admin/reception/testimonial");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function togglePublishedAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await togglePublished(id);
    revalidatePath("/admin/reception/testimonial");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteTestimonialAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteTestimonial(id);
    revalidatePath("/admin/reception/testimonial");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
