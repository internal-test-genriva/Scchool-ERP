import Link from "next/link";
import { MailIcon, ArrowLeftIcon } from "lucide-react";
import { ForgotPasswordForm } from "./forgot-password-form";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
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
            <MailIcon className="size-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#0a0a0a]">
              Forgot password
            </h1>
            <p className="text-sm text-[#6e655c]">
              We&apos;ll generate a one-time reset link for your account.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 ring-1 ring-[#e6dfd3] shadow-card">
          <ForgotPasswordForm />
        </div>

        <p className="text-xs text-[#6e655c]">
          Reset links expire after 60 minutes. If you don&apos;t receive one,
          ask your school admin to reset your password directly.
        </p>
      </div>
    </div>
  );
}
