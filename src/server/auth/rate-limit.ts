/**
 * DB-backed rate limiter for the login endpoint.
 *
 * No Redis — we store failed-login attempts in Postgres (`FailedLoginAttempt`)
 * and query within a rolling window. Cheap because logins are low-frequency
 * and the table is indexed on `(email, createdAt)` and `(ip, createdAt)`.
 *
 * Policy (intentionally conservative for a school ERP):
 *   - 5 failures within 15 minutes per email  → lock email for 15 minutes
 *   - 20 failures within 15 minutes per IP    → lock IP for 15 minutes
 *
 * Successful login does NOT clear past failures (so an attacker who happens
 * to know one valid password still doesn't reset the counter for unrelated
 * users), but the window naturally rolls forward.
 */
import { db } from "@/lib/db";

const WINDOW_MIN = 15;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 20;

export type LockoutCheck = {
  locked: boolean;
  reason?: "EMAIL_LOCKED" | "IP_LOCKED";
  retryAfterSec?: number;
};

function windowStart() {
  return new Date(Date.now() - WINDOW_MIN * 60 * 1000);
}

export async function checkLockout(email: string, ip: string | null): Promise<LockoutCheck> {
  const since = windowStart();
  const [emailCount, ipCount] = await Promise.all([
    db.failedLoginAttempt.count({
      where: { email: email.toLowerCase(), createdAt: { gte: since } },
    }),
    ip
      ? db.failedLoginAttempt.count({
          where: { ip, createdAt: { gte: since } },
        })
      : Promise.resolve(0),
  ]);

  if (emailCount >= MAX_PER_EMAIL) {
    const retryAfterSec = await secondsUntilOldestExpires(email, "email");
    return { locked: true, reason: "EMAIL_LOCKED", retryAfterSec };
  }
  if (ip && ipCount >= MAX_PER_IP) {
    const retryAfterSec = await secondsUntilOldestExpires(ip, "ip");
    return { locked: true, reason: "IP_LOCKED", retryAfterSec };
  }
  return { locked: false };
}

async function secondsUntilOldestExpires(key: string, kind: "email" | "ip"): Promise<number> {
  const oldest = await db.failedLoginAttempt.findFirst({
    where:
      kind === "email"
        ? { email: key.toLowerCase(), createdAt: { gte: windowStart() } }
        : { ip: key, createdAt: { gte: windowStart() } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  if (!oldest) return WINDOW_MIN * 60;
  const elapsedMs = Date.now() - oldest.createdAt.getTime();
  const remainingMs = WINDOW_MIN * 60 * 1000 - elapsedMs;
  return Math.max(1, Math.ceil(remainingMs / 1000));
}

export async function recordFailedLogin(
  email: string,
  ip: string | null,
  reason: "BAD_PASSWORD" | "NO_USER" | "INACTIVE" | "LOCKED",
) {
  await db.failedLoginAttempt.create({
    data: { email: email.toLowerCase(), ip: ip ?? null, reason },
  });
}

/**
 * Best-effort cleanup of expired rows. Cheap — runs on the same query as
 * lockout checks would, but we call it lazily so the table doesn't grow
 * forever in production.
 */
export async function purgeExpiredAttempts() {
  await db.failedLoginAttempt.deleteMany({
    where: { createdAt: { lt: windowStart() } },
  });
}
