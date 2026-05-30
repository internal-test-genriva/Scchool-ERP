"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { loginAction, type LoginState } from "./actions";

function formatRetry(sec: number): string {
  if (sec < 90) return `${sec} second${sec === 1 ? "" : "s"}`;
  const mins = Math.ceil(sec / 60);
  return `${mins} minute${mins === 1 ? "" : "s"}`;
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    undefined,
  );
  const [role, setRole] = useState("ADMIN");

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="role" value={role} />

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

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="role">Continue as</Label>
        <Select value={role} onValueChange={(v) => setRole(v ?? "ADMIN")}>
          <SelectTrigger id="role"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ADMIN">Admin</SelectItem>
            <SelectItem value="TEACHER">Teacher</SelectItem>
            <SelectItem value="STUDENT">Student</SelectItem>
            <SelectItem value="PARENT">Parent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {state?.error ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <p>{state.error}</p>
          {state.retryAfterSec ? (
            <p className="mt-1 text-xs text-rose-600/80">
              Try again in {formatRetry(state.retryAfterSec)}.
            </p>
          ) : null}
        </div>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
