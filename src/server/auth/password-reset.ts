/**
 * Password reset tokens.
 *
 * The raw token is never persisted — only its SHA-256 hash. The raw token is
 * returned exactly once to the caller of `createPasswordResetToken`. The
 * standard flow elsewhere would email it; in this single-tenant ERP without
 * an email provider, the UI surfaces the reset URL to the requester so they
 * can hand it off via WhatsApp / SMS / paper.
 *
 * Tokens expire after `RESET_TTL_MIN` minutes, are single-use (usedAt stamp),
 * and rotate `User.sessionVersion` when consumed so any existing JWT for that
 * user is invalidated immediately.
 */
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { hashPassword, passwordSchema } from "./password";
import { recordAudit } from "@/server/audit/log";

const RESET_TTL_MIN = 60;

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateRawToken(): string {
  // 32 bytes = 256 bits; URL-safe-ish (we use base64url)
  return randomBytes(32).toString("base64url");
}

export async function createPasswordResetToken(
  email: string,
  requestedIp: string | null,
): Promise<{ rawToken: string; expiresAt: Date } | null> {
  const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
  // Do NOT reveal whether the email exists — callers should always render a
  // generic "if an account exists, a reset link is available" message.
  if (!user || user.status !== "ACTIVE") return null;

  const raw = generateRawToken();
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + RESET_TTL_MIN * 60 * 1000);

  // Invalidate any previous unused tokens for this user — one active token
  // at a time keeps the surface small.
  await db.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });

  await db.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
      requestedIp: requestedIp ?? null,
    },
  });

  await recordAudit(
    {
      action: "auth.password_reset_requested",
      entity: "User",
      entityId: user.id,
      after: { requestedIp: requestedIp ?? null },
    },
    { actorId: user.id, actorName: user.name },
  );

  return { rawToken: raw, expiresAt };
}

export type ResetTokenLookup =
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: "INVALID" | "EXPIRED" | "USED" };

export async function lookupResetToken(rawToken: string): Promise<ResetTokenLookup> {
  const tokenHash = hashToken(rawToken);
  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!row) return { ok: false, reason: "INVALID" };
  if (row.usedAt) return { ok: false, reason: "USED" };
  if (row.expiresAt < new Date()) return { ok: false, reason: "EXPIRED" };
  return { ok: true, userId: row.userId, email: row.user.email };
}

export async function consumeResetToken(rawToken: string, newPassword: string) {
  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Weak password" };
  }
  const lookup = await lookupResetToken(rawToken);
  if (!lookup.ok) {
    return { ok: false as const, error: lookup.reason === "EXPIRED" ? "Reset link expired" : "Reset link is invalid or already used" };
  }
  const tokenHash = hashToken(rawToken);
  const passwordHash = await hashPassword(parsed.data);

  await db.$transaction([
    db.user.update({
      where: { id: lookup.userId },
      data: {
        passwordHash,
        mustChangePassword: false,
        lastPasswordChange: new Date(),
        sessionVersion: { increment: 1 },
      },
    }),
    db.passwordResetToken.update({
      where: { tokenHash },
      data: { usedAt: new Date() },
    }),
  ]);

  await recordAudit(
    {
      action: "auth.password_reset_completed",
      entity: "User",
      entityId: lookup.userId,
    },
    { actorId: lookup.userId },
  );

  return { ok: true as const };
}
