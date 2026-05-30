"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { checkLockout } from "@/server/auth/rate-limit";

export type LoginState = { error?: string; retryAfterSec?: number } | undefined;

async function callerIp(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip") ?? null;
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const ip = await callerIp();

  // Surface lockout to the user with a retry-after hint BEFORE attempting
  // (so we don't waste a slow bcrypt compare on a locked email).
  const pre = await checkLockout(email, ip);
  if (pre.locked) {
    return {
      error:
        pre.reason === "IP_LOCKED"
          ? "Too many failed sign-ins from this network. Try again in a few minutes."
          : "This account is temporarily locked after multiple failed attempts. Try again shortly.",
      retryAfterSec: pre.retryAfterSec,
    };
  }

  const redirectTo =
    role === "TEACHER" ? "/teacher" :
    role === "STUDENT" ? "/student" :
    role === "PARENT"  ? "/parent"  :
    "/admin";

  try {
    await signIn("credentials", { email, password, ip: ip ?? "", redirectTo });
  } catch (err) {
    if (err instanceof AuthError) {
      // Re-check after the attempt — if the rate limiter now considers us
      // locked it means this attempt put us over.
      const post = await checkLockout(email, ip);
      if (post.locked) {
        return {
          error:
            "Too many failed sign-ins. Account temporarily locked. Try again shortly.",
          retryAfterSec: post.retryAfterSec,
        };
      }
      return { error: "Invalid email or password." };
    }
    throw err;
  }
  return undefined;
}
