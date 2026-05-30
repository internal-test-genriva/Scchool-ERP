"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireRole } from "@/server/auth/guard";
import { getStaffByUserId } from "@/server/staff/service";
import { recordPunch } from "@/server/punch/service";

export type ActionResult = { ok: true; type: "IN" | "OUT" } | { ok: false; error: string };

export async function punchAction(type: "IN" | "OUT"): Promise<ActionResult> {
  const session = await requireRole(["TEACHER"]);
  const staff = await getStaffByUserId(session.user.id);
  if (!staff) return { ok: false, error: "Staff profile not linked to your account." };

  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    hdrs.get("x-real-ip") ??
    null;
  const userAgent = hdrs.get("user-agent") ?? null;

  try {
    await recordPunch(staff.id, type, { ip, userAgent });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/teacher/punch");
  return { ok: true, type };
}
