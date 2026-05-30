"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { createTransfer, transferCreateSchema } from "@/server/student-transfer/service";

export type Result = { ok: true } | { ok: false; error: string };

export async function createTransferAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = transferCreateSchema.safeParse({
    studentId: formData.get("studentId"),
    kind: formData.get("kind"),
    toSectionId: formData.get("toSectionId") || undefined,
    effectiveDate: formData.get("effectiveDate"),
    reason: formData.get("reason") || undefined,
    notes: formData.get("notes") || undefined,
    approvedBy: formData.get("approvedBy") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createTransfer(parsed.data);
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/transfer");
    revalidatePath(`/admin/students/${parsed.data.studentId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
