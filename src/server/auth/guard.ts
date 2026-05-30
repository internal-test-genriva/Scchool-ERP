import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "@/lib/nav";

/**
 * Per-request memoized session lookup.
 *
 * Layouts, pages, and server actions all call requireRole/requireSession
 * during the same render tree (admin layout → page → multiple child
 * components → server action). Without caching, each call invokes auth(),
 * which decodes the JWT and runs the (now-throttled) callback fresh.
 * React's `cache()` dedupes them so we only resolve the session ONCE per
 * incoming request.
 */
const cachedAuth = cache(() => auth());

/**
 * Resolve a session or bounce to /login.
 *
 * If the user has `mustChangePassword=true` they are pushed to the change
 * password page first. The change-password page itself opts out by passing
 * `{ allowMustChangePassword: true }` so the redirect chain doesn't loop.
 */
export async function requireSession(opts: { allowMustChangePassword?: boolean } = {}) {
  const session = await cachedAuth();
  if (!session?.user) redirect("/login");
  if (!opts.allowMustChangePassword && session.user.mustChangePassword) {
    redirect("/change-password?reason=must_change");
  }
  return session;
}

export async function requireRole(allowed: Role[]) {
  const session = await requireSession();
  if (!allowed.includes(session.user.role)) {
    redirect(`/login?error=forbidden&role=${encodeURIComponent(session.user.role)}`);
  }
  return session;
}
