"use server";

import { redirect } from "next/navigation";
import { consumeResetToken } from "@/server/auth/password-reset";

export type ResetState =
  | { ok?: boolean; error?: string }
  | undefined;

export async function resetPasswordAction(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!token) return { error: "Missing reset token." };
  if (!password) return { error: "New password is required." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const result = await consumeResetToken(token, password);
  if (!result.ok) return { error: result.error };

  redirect("/login?notice=password_changed");
}
