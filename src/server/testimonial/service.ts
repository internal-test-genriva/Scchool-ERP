import { z } from "zod";
import type { TestimonialRole } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const testimonialRoles = ["PARENT", "STUDENT", "ALUMNI", "STAFF", "GUEST", "OTHER"] as const;

export const testimonialCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.enum(testimonialRoles).default("PARENT"),
  designation: z.string().max(120).optional().nullable(),
  photoUrl: z.union([z.string().url(), z.literal("")]).transform((v) => (v ? v : null)).nullable().optional(),
  message: z.string().min(10).max(4000),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(100),
});

export type TestimonialCreateInput = z.infer<typeof testimonialCreateSchema>;

export async function listTestimonials(params: { publishedOnly?: boolean } = {}) {
  return db.testimonial.findMany({
    where: params.publishedOnly ? { published: true } : {},
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function getTestimonial(id: string) {
  return db.testimonial.findUnique({ where: { id } });
}

export async function createTestimonial(input: TestimonialCreateInput) {
  const created = await db.testimonial.create({
    data: {
      name: input.name.trim(),
      role: input.role as TestimonialRole,
      designation: input.designation ?? null,
      photoUrl: input.photoUrl ?? null,
      message: input.message.trim(),
      rating: input.rating,
      featured: input.featured,
      published: input.published,
      sortOrder: input.sortOrder,
    },
  });
  await recordAudit({
    action: "testimonial.create",
    entity: "Testimonial",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateTestimonial(id: string, input: TestimonialCreateInput) {
  const before = await db.testimonial.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.testimonial.update({
    where: { id },
    data: {
      name: input.name.trim(),
      role: input.role as TestimonialRole,
      designation: input.designation ?? null,
      photoUrl: input.photoUrl ?? null,
      message: input.message.trim(),
      rating: input.rating,
      featured: input.featured,
      published: input.published,
      sortOrder: input.sortOrder,
    },
  });
  await recordAudit({
    action: "testimonial.update",
    entity: "Testimonial",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function toggleFeatured(id: string) {
  const before = await db.testimonial.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.testimonial.update({
    where: { id },
    data: { featured: !before.featured },
  });
  await recordAudit({
    action: "testimonial.toggle_featured",
    entity: "Testimonial",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function togglePublished(id: string) {
  const before = await db.testimonial.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const updated = await db.testimonial.update({
    where: { id },
    data: { published: !before.published },
  });
  await recordAudit({
    action: "testimonial.toggle_published",
    entity: "Testimonial",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteTestimonial(id: string) {
  const before = await db.testimonial.findUnique({ where: { id } });
  if (!before) return;
  await db.testimonial.delete({ where: { id } });
  await recordAudit({
    action: "testimonial.delete",
    entity: "Testimonial",
    entityId: id,
    before,
  });
}

export async function testimonialStats() {
  const [total, published, featured] = await Promise.all([
    db.testimonial.count(),
    db.testimonial.count({ where: { published: true } }),
    db.testimonial.count({ where: { featured: true } }),
  ]);
  const ratings = await db.testimonial.findMany({ select: { rating: true } });
  const avgRating = ratings.length > 0
    ? ratings.reduce((t, r) => t + r.rating, 0) / ratings.length
    : 0;
  return { total, published, featured, avgRating };
}
