import Link from "next/link";
import { SparklesIcon, ShieldCheckIcon, ZapIcon } from "lucide-react";
import { LoginForm } from "./login-form";
import { BrandLogo } from "@/components/brand-logo";

/**
 * Two-zone login (matches the reference):
 *   - Left visual panel: dark canvas with brand gradient + marketing bullets
 *   - Right form panel: warm off-white with the actual form
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; role?: string }>;
}) {
  const sp = await searchParams;
  const queryError = sp.error ?? null;
  const queryNotice = sp.notice ?? null;
  const queryRole = sp.role ?? null;
  return (
    <div className="flex min-h-screen flex-1 bg-black">
      {/* LEFT — dark visual panel */}
      <div className="relative hidden flex-1 overflow-hidden p-3 lg:flex">
        <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-3xl bg-[#0a0a0a] p-12 text-white">
          {/* Gradient blob backdrop */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-32 -right-32 h-[480px] w-[480px] rounded-full opacity-70 blur-3xl"
            style={{
              background:
                "radial-gradient(circle at center, rgba(241,96,1,0.45), rgba(193,8,1,0.25), transparent 70%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-40 -left-32 h-[420px] w-[420px] rounded-full opacity-50 blur-3xl"
            style={{
              background:
                "radial-gradient(circle at center, rgba(217,195,171,0.35), transparent 70%)",
            }}
          />

          {/* Top — brand mark */}
          <div className="relative flex items-center gap-3">
            <BrandLogo size={40} priority className="rounded-xl" />
            <div>
              <p className="font-display text-base font-semibold">School ERP</p>
              <p className="text-xs text-white/50">Unified operations for K-12</p>
            </div>
          </div>

          {/* Middle — pitch */}
          <div className="relative space-y-8">
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight">
              The <span className="text-gradient">complete</span>
              <br />
              school management
              <br />
              platform.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-white/65">
              Students, staff, payroll, attendance, fees, exams, transport, and the
              reception desk — all from one calm workspace.
            </p>

            <ul className="space-y-3 text-sm">
              {[
                { icon: SparklesIcon, label: "Modern, futuristic admin experience" },
                { icon: ShieldCheckIcon, label: "Audit-logged mutations on every change" },
                { icon: ZapIcon, label: "Instant search across students, staff, classes" },
              ].map((b) => (
                <li key={b.label} className="flex items-center gap-3 text-white/75">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-white/[0.06] ring-1 ring-white/10">
                    <b.icon className="size-3.5 text-brand-400" />
                  </span>
                  {b.label}
                </li>
              ))}
            </ul>
          </div>

          {/* Bottom — footer */}
          <p className="relative text-[11px] text-white/35">
            © {new Date().getFullYear()} School ERP. Built for India&apos;s K-12.
          </p>
        </div>
      </div>

      {/* RIGHT — form panel */}
      <div className="relative flex w-full items-center justify-center bg-[#f4f0ea] p-6 lg:w-[520px] lg:p-12">
        <div className="w-full max-w-sm space-y-7">
          <div className="lg:hidden">
            <Link href="/" className="text-xs text-[#6e655c] hover:text-[#0a0a0a]">
              ← Home
            </Link>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e6dfd3] bg-white px-3 py-1 text-[11px] text-[#6e655c]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Live · single-tenant
            </div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#0a0a0a]">
              Welcome back
            </h2>
            <p className="text-sm text-[#6e655c]">
              Sign in with your role-based account to continue.
            </p>
          </div>

          {queryNotice === "password_changed" ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              Password updated. Sign in with your new password.
            </div>
          ) : queryNotice === "signed_out" ? (
            <div className="rounded-2xl border border-[#e6dfd3] bg-white/70 p-3 text-sm text-[#3a3530]">
              You&apos;ve been signed out.
            </div>
          ) : null}

          {queryError === "forbidden" ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Your account doesn&apos;t have access to that area
              {queryRole ? <> &middot; signed in as <strong className="font-semibold">{queryRole}</strong></> : null}.
              Choose the matching role below and sign in again.
            </div>
          ) : queryError === "session_expired" ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Your session has expired. Please sign in again.
            </div>
          ) : null}

          <div className="rounded-2xl bg-white p-6 ring-1 ring-[#e6dfd3] shadow-card">
            <LoginForm />
          </div>

          <div className="flex items-center justify-between text-xs">
            <Link
              href="/forgot-password"
              className="font-medium text-[#3a3530] underline-offset-4 hover:underline"
            >
              Forgot your password?
            </Link>
            <span className="text-[#6e655c]">Need help? Contact your school admin.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
