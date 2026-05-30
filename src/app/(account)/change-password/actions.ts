"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/guard";
import { changeOwnPassword } from "@/server/auth/change-password";
import { signOut } from "@/auth";

export type ChangePasswordState =
  | { error?: string; ok?: boolean }
  | undefined;

export async function changePasswordAction(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await requireSession({ allowMustChangePassword: true });
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!currentPassword || !newPassword) {
    return { error: "Both current and new password are required." };
  }
  if (newPassword !== confirm) {
    return { error: "New password and confirmation do not match." };
  }

  const result = await changeOwnPassword(session.user.id, currentPassword, newPassword);
  if (!result.ok) return { error: result.error };

  // We bumped sessionVersion in the service — the current JWT is now stale.
  // Sign out so the user is forced to log in with the new password.
  await signOut({ redirect: false });
  redirect("/login?notice=password_changed");
}
