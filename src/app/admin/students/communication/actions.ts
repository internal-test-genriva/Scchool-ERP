"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { sendCommunication, sendSchema } from "@/server/student-communication/service";

export type Result =
  | { ok: true; recipients: number }
  | { ok: false; error: string };

export async function sendCommunicationAction(formData: FormData): Promise<Result> {
  await requireRole(["ADMIN", "TEACHER"]);
  const studentIdsRaw = formData.get("studentIds");
  let studentIds: string[] | undefined;
  if (typeof studentIdsRaw === "string" && studentIdsRaw.trim()) {
    try { studentIds = JSON.parse(studentIdsRaw); } catch { /* ignore */ }
  }
  const parsed = sendSchema.safeParse({
    subject: formData.get("subject"),
    body: formData.get("body"),
    channel: formData.get("channel") || "INAPP",
    audience: formData.get("audience") || "BOTH",
    studentIds,
    sectionId: formData.get("sectionId") || undefined,
    classId: formData.get("classId") || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    const r = await sendCommunication(parsed.data);
    revalidatePath("/admin/students/communication");
    return { ok: true, recipients: r.recipients };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
