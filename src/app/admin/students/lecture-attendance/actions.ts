"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { bulkMarkLecture, markLectureSchema } from "@/server/lecture-attendance/service";

export type LectureResult = { ok: true; marked: number } | { ok: false; error: string };

export async function bulkMarkLectureAction(formData: FormData): Promise<LectureResult> {
  await requireRole(["ADMIN", "TEACHER"]);
  const rowsRaw = formData.get("rows");
  let rows: Array<{ studentId: string; status: string; remark?: string | null }> = [];
  if (typeof rowsRaw === "string") {
    try { rows = JSON.parse(rowsRaw); } catch { return { ok: false, error: "Invalid rows" }; }
  }
  const parsed = markLectureSchema.safeParse({
    sectionId: formData.get("sectionId"),
    subjectId: formData.get("subjectId") || undefined,
    date: formData.get("date"),
    periodNumber: formData.get("periodNumber"),
    rows,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await bulkMarkLecture(parsed.data);
    revalidatePath("/admin/students/lecture-attendance");
    return { ok: true, marked: r.marked };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
