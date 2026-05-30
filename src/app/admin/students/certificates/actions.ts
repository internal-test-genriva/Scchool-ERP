"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createCertificate,
  certificateCreateSchema,
  deleteCertificate,
  buildBonafideTemplate,
  buildTransferTemplate,
  buildCharacterTemplate,
} from "@/server/student-certificate/service";

export type Result = { ok: true; id?: string; body?: string } | { ok: false; error: string };

export async function createCertificateAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = certificateCreateSchema.safeParse({
    studentId: formData.get("studentId"),
    kind: formData.get("kind"),
    issueDate: formData.get("issueDate"),
    purpose: formData.get("purpose") || undefined,
    body: formData.get("body"),
    issuedBy: formData.get("issuedBy") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const c = await createCertificate(parsed.data);
    revalidatePath("/admin/students/certificates");
    revalidatePath(`/admin/students/${parsed.data.studentId}`);
    return { ok: true, id: c.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteCertificateAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteCertificate(id);
    revalidatePath("/admin/students/certificates");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function previewTemplateAction(
  studentId: string,
  kind: "BONAFIDE" | "TRANSFER" | "CHARACTER",
  purpose?: string,
): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    let body = "";
    if (kind === "BONAFIDE") body = await buildBonafideTemplate(studentId, purpose);
    else if (kind === "TRANSFER") body = await buildTransferTemplate(studentId);
    else body = await buildCharacterTemplate(studentId);
    return { ok: true, body };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
