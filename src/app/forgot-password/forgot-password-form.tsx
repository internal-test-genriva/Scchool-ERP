"use client";

import { useActionState, useState } from "react";
import { CheckCircle2Icon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestResetAction, type ForgotState } from "./actions";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<ForgotState, FormData>(
    requestResetAction,
    undefined,
  );
  const [copied, setCopied] = useState(false);

  if (state?.ok) {
    return (
      <div className="space-y-3">
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 flex gap-2">
          <CheckCircle2Icon className="size-4 mt-0.5 shrink-0" />
          <p>
            If an account exists for that email, a reset link has been
            generated.
          </p>
        </div>

        {state.resetUrl ? (
          <div className="space-y-2 rounded-md border border-dashed border-[#d9d2c4] bg-[#f9f6f0] p-3 text-xs">
            <p className="font-medium text-[#3a3530]">
              Single-tenant fallback &middot; no email provider wired
            </p>
            <p className="text-[#6e655c]">
              Copy this link and share it via your school&apos;s usual channel
              (WhatsApp, SMS, in person). It expires
              {state.expiresAt
                ? ` at ${new Date(state.expiresAt).toLocaleString()}`
                : " in 60 minutes"}
              .
            </p>
            <div className="flex items-stretch gap-2">
              <code className="flex-1 truncate rounded bg-white px-2 py-1.5 font-mono text-[11px] text-[#0a0a0a] ring-1 ring-[#e6dfd3]">
                {state.resetUrl}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(state.resetUrl ?? "");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                <CopyIcon className="size-3.5" />
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@school.local"
        />
      </div>

      {state && "error" in state && state.error ? (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Generating…" : "Send reset link"}
      </Button>
    </form>
  );
}
