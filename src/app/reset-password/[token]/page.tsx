import Link from "next/link";
import { KeyRoundIcon, ArrowLeftIcon, ShieldAlertIcon } from "lucide-react";
import { lookupResetToken } from "@/server/auth/password-reset";
import { ResetPasswordForm } from "./reset-password-form";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const lookup = await lookupResetToken(token);

  const failureMessage =
    !lookup.ok && lookup.reason === "EXPIRED"
      ? "This reset link has expired. Request a fresh one."
      : !lookup.ok
      ? "This reset link is invalid or has already been used."
      : null;

  return (
    <div className="min-h-screen bg-[#f4f0ea] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-[#6e655c] hover:text-[#0a0a0a]"
        >
          <ArrowLeftIcon className="size-3.5" />
          Back to sign in
        </Link>

        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-[#0a0a0a] text-white">
            <KeyRoundIcon className="size-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#0a0a0a]">
              Reset password
            </h1>
            <p className="text-sm text-[#6e655c]">
              {lookup.ok
                ? `Set a new password for ${lookup.email}`
                : "Link issue"}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 ring-1 ring-[#e6dfd3] shadow-card">
          {failureMessage ? (
            <div className="space-y-3">
              <div className="flex gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <ShieldAlertIcon className="size-4 mt-0.5 shrink-0" />
                <p>{failureMessage}</p>
              </div>
              <Link
                href="/forgot-password"
                className="block text-center text-sm font-medium text-[#3a3530] underline-offset-4 hover:underline"
              >
                Request a new reset link
              </Link>
            </div>
          ) : (
            <ResetPasswordForm token={token} />
          )}
        </div>

        <p className="text-xs text-[#6e655c]">
          Password must be 10+ characters with at least one uppercase, one
          lowercase, and one digit.
        </p>
      </div>
    </div>
  );
}
