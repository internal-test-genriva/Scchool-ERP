"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  bulkEditSchema,
  bulkEditStudents,
  assignRollNumbers,
  rollNumberAssignSchema,
} from "@/server/student/service";

export type BulkResult =
  | { ok: true; updated: number }
  | { ok: false; error: string };

export async function bulkEditStudentsAction(formData: FormData): Promise<BulkResult> {
  await requireRole(["ADMIN"]);
  const studentIdsRaw = formData.get("studentIds");
  if (typeof studentIdsRaw !== "string") {
    return { ok: false, error: "studentIds missing" };
  }
  let studentIds: string[] = [];
  try {
    studentIds = JSON.parse(studentIdsRaw) as string[];
  } catch {
    return { ok: false, error: "Invalid studentIds" };
  }

  const parsed = bulkEditSchema.safeParse({
    studentIds,
    status: formData.get("status") || undefined,
    sectionId: formData.get("sectionId") || undefined,
    bloodGroup: formData.get("bloodGroup") || undefined,
    category: formData.get("category") || undefined,
    religion: formData.get("religion") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    const { updated } = await bulkEditStudents(parsed.data);
    revalidatePath("/admin/students");
    return { ok: true, updated };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function assignRollNumbersAction(formData: FormData): Promise<BulkResult> {
  await requireRole(["ADMIN"]);
  const manualRaw = formData.get("manual");
  let manual: Array<{ studentId: string; rollNo: string }> | undefined;
  if (typeof manualRaw === "string" && manualRaw.trim().length > 0) {
    try {
      manual = JSON.parse(manualRaw);
    } catch {
      return { ok: false, error: "Invalid manual roll-number list" };
    }
  }

  const parsed = rollNumberAssignSchema.safeParse({
    sectionId: formData.get("sectionId"),
    mode: formData.get("mode") || "ALPHA",
    prefix: formData.get("prefix") || "",
    startFrom: formData.get("startFrom") || 1,
    manual,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    const { updated } = await assignRollNumbers(parsed.data);
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/roll-numbers");
    return { ok: true, updated };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
