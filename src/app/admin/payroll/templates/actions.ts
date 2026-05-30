"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createTemplate, updateTemplate, deleteTemplate, templateCreateSchema,
  addTemplateComponent, removeTemplateComponent, applyTemplateToStaff,
} from "@/server/salary-template/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = typeof v === "string" ? v : v.name;
  return obj;
}

export async function createTemplateAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = templateCreateSchema.safeParse({
    ...readForm(formData),
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const t = await createTemplate(parsed.data);
    revalidatePath("/admin/payroll/templates");
    return { ok: true, id: t.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateTemplateAction(id: string, formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = templateCreateSchema.safeParse({
    ...readForm(formData),
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateTemplate(id, parsed.data);
    revalidatePath("/admin/payroll/templates");
    revalidatePath(`/admin/payroll/templates/${id}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteTemplateAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteTemplate(id);
    revalidatePath("/admin/payroll/templates");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addTemplateComponentAction(
  templateId: string,
  componentId: string,
  valueRupeesOrPercent?: number,
): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await addTemplateComponent(templateId, componentId, valueRupeesOrPercent);
    revalidatePath(`/admin/payroll/templates/${templateId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function removeTemplateComponentAction(
  templateId: string,
  componentId: string,
): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await removeTemplateComponent(templateId, componentId);
    revalidatePath(`/admin/payroll/templates/${templateId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function applyTemplateAction(
  templateId: string,
  staffIds: string[],
): Promise<Result & { count?: number }> {
  await requireRole(["ADMIN"]);
  try {
    const r = await applyTemplateToStaff(templateId, staffIds);
    revalidatePath("/admin/payroll/templates");
    revalidatePath(`/admin/payroll/templates/${templateId}`);
    return { ok: true, count: r.count };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
