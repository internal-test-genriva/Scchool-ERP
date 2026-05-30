"use server";

import { revalidatePath } from "next/cache";
import type { InquiryStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import {
  createInquiry, updateInquiry, deleteInquiry,
  setInquiryStatus, inquiryCreateSchema,
} from "@/server/inquiry/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createInquiryAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = inquiryCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const c = await createInquiry(parsed.data);
    revalidatePath("/admin/reception/inquiry");
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateInquiryAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const parsed = inquiryCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateInquiry(id, parsed.data);
    revalidatePath("/admin/reception/inquiry");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setStatusAction(id: string, status: InquiryStatus, closedReason?: string): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  try {
    await setInquiryStatus(id, status, closedReason);
    revalidatePath("/admin/reception/inquiry");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteInquiryAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteInquiry(id);
    revalidatePath("/admin/reception/inquiry");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
