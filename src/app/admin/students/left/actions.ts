"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  separateStudent,
  separationSchema,
  reinstateStudent,
} from "@/server/student-separation/service";

export type LeftResult = { ok: true } | { ok: false; error: string };

export async function separateStudentAction(formData: FormData): Promise<LeftResult> {
  await requireRole(["ADMIN"]);
  const parsed = separationSchema.safeParse({
    studentId: formData.get("studentId"),
    separationReason: formData.get("separationReason"),
    separationDate: formData.get("separationDate"),
    separationNotes: formData.get("separationNotes") || undefined,
    destinationSchool: formData.get("destinationSchool") || undefined,
    tcIssued: formData.get("tcIssued") === "on" || formData.get("tcIssued") === "true",
    feesCleared: formData.get("feesCleared") === "on" || formData.get("feesCleared") === "true",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  try {
    await separateStudent(parsed.data);
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/left");
    revalidatePath(`/admin/students/${parsed.data.studentId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function reinstateStudentAction(id: string): Promise<LeftResult> {
  await requireRole(["ADMIN"]);
  try {
    await reinstateStudent(id);
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/left");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
