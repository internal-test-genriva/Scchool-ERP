"use server";

import { revalidatePath } from "next/cache";
import type { Role } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import { setRoleGrant } from "@/server/permission/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

const ROLES: Role[] = ["ADMIN", "TEACHER", "STUDENT", "PARENT"];

export async function toggleGrantAction(
  permissionId: string,
  role: string,
  granted: boolean,
): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  if (!ROLES.includes(role as Role)) {
    return { ok: false, error: "Invalid role" };
  }
  try {
    await setRoleGrant(permissionId, role as Role, granted);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/admin/staff/roles");
  return { ok: true };
}
