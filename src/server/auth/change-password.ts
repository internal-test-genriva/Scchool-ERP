/**
 * Change-password flow for an authenticated user.
 *
 * Requires the user to prove they hold the current password, then writes a
 * fresh bcrypt-12 hash, clears `mustChangePassword`, stamps
 * `lastPasswordChange`, and bumps `sessionVersion` so every other JWT for
 * this user is instantly invalidated.
 */
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import { hashPassword, passwordSchema } from "./password";
import { recordAudit } from "@/server/audit/log";

export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; error: string };

export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Weak password" };
  }

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.status !== "ACTIVE") {
    return { ok: false, error: "Account not found or inactive" };
  }

  const ok = await compare(currentPassword, user.passwordHash);
  if (!ok) return { ok: false, error: "Current password is incorrect" };

  // Reject reuse of the same password (cheap check via direct compare with
  // the freshly-hashed value isn't possible because bcrypt salts every hash).
  const reuse = await compare(parsed.data, user.passwordHash);
  if (reuse) return { ok: false, error: "New password must differ from the current one" };

  const passwordHash = await hashPassword(parsed.data);

  await db.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      mustChangePassword: false,
      lastPasswordChange: new Date(),
      sessionVersion: { increment: 1 },
    },
  });

  await recordAudit(
    {
      action: "auth.password_changed",
      entity: "User",
      entityId: userId,
    },
    { actorId: userId, actorName: user.name },
  );

  return { ok: true };
}

/**
 * Admin-initiated password reset for any user. Skips the current-password
 * check, sets `mustChangePassword=true`, bumps sessionVersion, and returns
 * the generated raw temp password so the admin can hand it to the user.
 */
export async function adminResetPassword(targetUserId: string): Promise<{ ok: true; tempPassword: string } | { ok: false; error: string }> {
  const user = await db.user.findUnique({ where: { id: targetUserId } });
  if (!user) return { ok: false, error: "User not found" };

  const { generateAndHashTempPassword } = await import("./password");
  const { raw, passwordHash } = await generateAndHashTempPassword();

  await db.user.update({
    where: { id: targetUserId },
    data: {
      passwordHash,
      mustChangePassword: true,
      lastPasswordChange: new Date(),
      sessionVersion: { increment: 1 },
    },
  });

  await recordAudit({
    action: "auth.admin_password_reset",
    entity: "User",
    entityId: targetUserId,
    after: { mustChangePassword: true },
  });

  return { ok: true, tempPassword: raw };
}
