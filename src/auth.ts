import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import type { Role } from "@/lib/nav";
import { checkLockout, recordFailedLogin } from "@/server/auth/rate-limit";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      mustChangePassword: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    mustChangePassword: boolean;
    sessionVersion?: number;
  }
}

type AppJWT = {
  id?: string;
  role?: Role;
  mustChangePassword?: boolean;
  sessionVersion?: number;
  // Epoch ms of the last time we re-validated this token against the DB.
  // The freshness check is throttled to FRESHNESS_INTERVAL_MS so normal
  // page navigations do NOT pay a Postgres round-trip per render.
  // Session invalidation lag is therefore bounded by that interval.
  checkedAt?: number;
  [key: string]: unknown;
};

// 60-second freshness window. Password change / admin reset / deactivation
// all still propagate via sessionVersion — they just take up to a minute.
// For an ERP this trade is correct: navigation stays snappy.
const FRESHNESS_INTERVAL_MS = 60_000;

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  // Optional IP forwarded from the action so the rate limiter can key on it.
  // Never trust this from a real browser — only the server action sets it.
  ip: z.string().nullable().optional(),
});

/**
 * Signal "this credentials authorize() failed and the caller should NOT
 * retry" by returning null. The reason is captured in FailedLoginAttempt.
 *
 * We intentionally do not differentiate "user not found" vs "bad password"
 * in the response — Auth.js will surface a generic "CredentialsSignin"
 * error and the login action shows a single generic message. The rate
 * limiter sees the granular reason via `recordFailedLogin`.
 */
export const { auth, handlers, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 12 * 60 * 60,        // 12 hours
    updateAge: 60 * 60,          // refresh every 1 hour
  },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
        ip: {},
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase();
        const ip = parsed.data.ip ?? null;

        // Rate-limit BEFORE doing the bcrypt compare. bcrypt-12 is ~250ms,
        // so without this check a single email can DoS itself.
        const lockout = await checkLockout(email, ip);
        if (lockout.locked) {
          await recordFailedLogin(email, ip, "LOCKED");
          return null;
        }

        const user = await db.user.findUnique({ where: { email } });
        if (!user) {
          await recordFailedLogin(email, ip, "NO_USER");
          return null;
        }
        if (user.status !== "ACTIVE") {
          await recordFailedLogin(email, ip, "INACTIVE");
          return null;
        }

        const ok = await compare(parsed.data.password, user.passwordHash);
        if (!ok) {
          await recordFailedLogin(email, ip, "BAD_PASSWORD");
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      const t = token as AppJWT;

      // Sign-in path — copy claims from the User returned by authorize().
      if (user) {
        t.id = user.id as string;
        t.role = user.role;
        t.mustChangePassword = user.mustChangePassword;
        t.sessionVersion = user.sessionVersion ?? 0;
        t.checkedAt = Date.now();
        return t;
      }

      // Manual session.update() — re-pull fresh user immediately (used right
      // after a password change to clear mustChangePassword and bump version).
      if (trigger === "update" && t.id) {
        const fresh = await db.user.findUnique({
          where: { id: t.id },
          select: { role: true, mustChangePassword: true, sessionVersion: true, status: true },
        });
        if (!fresh || fresh.status !== "ACTIVE") return {} as AppJWT;
        t.role = fresh.role;
        t.mustChangePassword = fresh.mustChangePassword;
        t.sessionVersion = fresh.sessionVersion;
        t.checkedAt = Date.now();
        return t;
      }

      // Throttled freshness check on regular page navigations.
      //
      // The previous version did `db.user.findUnique` on EVERY request to
      // validate sessionVersion. With Neon's pooled connection at ~80-200ms
      // round-trip and auth() being called by layout + page + each server
      // action, that added 300-800ms of pure latency to every navigation.
      //
      // Now: if we've validated within the last FRESHNESS_INTERVAL_MS, skip
      // the DB hit entirely. The session-invalidation guarantee weakens
      // from "instant" to "within 60 seconds" — acceptable for an ERP, and
      // the only loss is that a freshly-revoked user can keep clicking for
      // up to a minute. Password change / admin reset / deactivation all
      // still propagate via sessionVersion mismatch on the next refresh.
      if (t.id) {
        const lastChecked = typeof t.checkedAt === "number" ? t.checkedAt : 0;
        if (Date.now() - lastChecked < FRESHNESS_INTERVAL_MS) {
          return t;
        }
        const fresh = await db.user.findUnique({
          where: { id: t.id },
          select: { role: true, mustChangePassword: true, sessionVersion: true, status: true },
        });
        if (!fresh || fresh.status !== "ACTIVE") {
          return {} as AppJWT;
        }
        if ((t.sessionVersion ?? 0) !== fresh.sessionVersion) {
          return {} as AppJWT;
        }
        t.role = fresh.role;
        t.mustChangePassword = fresh.mustChangePassword;
        t.checkedAt = Date.now();
      }
      return t;
    },
    session({ session, token }) {
      const t = token as AppJWT;
      if (!t.id) {
        // Token was invalidated — return a session with no user. The layout
        // guards will redirect to /login on the next request.
        return { ...session, user: undefined as never };
      }
      session.user.id = t.id;
      if (t.role) session.user.role = t.role;
      session.user.mustChangePassword = Boolean(t.mustChangePassword);
      return session;
    },
  },
});
