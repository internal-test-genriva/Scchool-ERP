import { Suspense } from "react";
import { KeyRoundIcon, ShieldCheckIcon } from "lucide-react";
import { requireSession } from "@/server/auth/guard";
import { ChangePasswordForm } from "./change-password-form";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  const session = await requireSession({ allowMustChangePassword: true });
  const sp = await searchParams;
  const reason = sp.reason ?? null;
  const next = sp.next ?? null;

  return (
    <div className="min-h-screen bg-[#f4f0ea] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-[#0a0a0a] text-white">
            <KeyRoundIcon className="size-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#0a0a0a]">
              {reason === "must_change" ? "Set a new password" : "Change password"}
            </h1>
            <p className="text-sm text-[#6e655c]">
              Signed in as {session.user.email}
            </p>
          </div>
        </div>

        {reason === "must_change" ? (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900 flex gap-2">
            <ShieldCheckIcon className="size-4 mt-0.5 shrink-0" />
            <p>
              Your account is using a temporary password. Set a new one to
              continue. Existing sessions on other devices will be signed out.
            </p>
          </div>
        ) : null}

        <div className="rounded-2xl bg-white p-6 ring-1 ring-[#e6dfd3] shadow-card">
          <Suspense>
            <ChangePasswordForm next={next} />
          </Suspense>
        </div>

        <p className="text-xs text-[#6e655c]">
          Password must be 10+ characters with at least one uppercase, one
          lowercase, and one digit.
        </p>
      </div>
    </div>
  );
}
