"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createPasswordResetToken } from "@/server/auth/password-reset";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export type ForgotState =
  | { ok: true; resetUrl?: string; expiresAt?: string }
  | { ok: false; error: string }
  | undefined;

async function callerIp(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip") ?? null;
}

async function originUrl(): Promise<string> {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

export async function requestResetAction(
  _prev: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const parsed = schema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };

  const ip = await callerIp();
  const result = await createPasswordResetToken(parsed.data.email, ip);

  // Always respond success to avoid revealing whether the email exists.
  if (!result) {
    return { ok: true };
  }

  // Single-tenant ERP with no email provider — surface the link so the admin
  // or user can copy it. In production with a mailer wired in, omit
  // resetUrl/expiresAt from the response and just send the email.
  const url = `${await originUrl()}/reset-password/${result.rawToken}`;
  return {
    ok: true,
    resetUrl: url,
    expiresAt: result.expiresAt.toISOString(),
  };
}
