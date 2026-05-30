import { Suspense } from "react";
import Link from "next/link";
import {
  GraduationCapIcon, UsersIcon, BanknoteIcon, ReceiptIndianRupeeIcon,
  CakeIcon, ClipboardListIcon, MessageSquareIcon, DoorOpenIcon,
  PalmtreeIcon, FingerprintIcon, AlertCircleIcon, TrendingUpIcon,
  SchoolIcon, BookOpenIcon, BuildingIcon, UserMinusIcon,
  ArrowRightIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { Sparkline } from "@/components/charts/sparkline";
import { LineChart } from "@/components/charts/line-chart";
import { BarChart } from "@/components/charts/bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { ProgressRing } from "@/components/charts/progress-ring";
import { HorizontalBars } from "@/components/charts/horizontal-bars";
import { StatCardsSkeleton } from "@/components/section-loader";
import { getDashboardStats } from "@/server/dashboard/service";
import { formatINR, formatDateTime, initials } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Streaming dashboard.
 *
 * The PageHeader renders instantly. The data-heavy body (38 db calls
 * even with the existing 60s cache layer on the cold-hit case) is wrapped
 * in a single Suspense boundary so the user sees the page shell + spinner
 * skeletons immediately while the data resolves in the background.
 *
 * Why one Suspense and not many? Every section reads from the same
 * `getDashboardStats()` call, which is already a single batched/cached
 * roundtrip. Splitting into multiple Suspense boundaries here would NOT
 * give more streaming benefit (the data arrives as one unit) — it would
 * just complicate the code without speed gain.
 */
export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Live snapshot of the school."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardBody />
      </Suspense>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <StatCardsSkeleton count={4} />
      <StatCardsSkeleton count={7} />
    </div>
  );
}

async function DashboardBody() {
  const s = await getDashboardStats();
  const totalStudents = s.headline.studentsActive;
  const malePct = totalStudents > 0 ? Math.round((s.headline.studentsMale / totalStudents) * 100) : 0;
  const femalePct = totalStudents > 0 ? Math.round((s.headline.studentsFemale / totalStudents) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* ── KPI row 1 — headline counts with sparklines ───────────────────── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active students"
          value={s.headline.studentsActive}
          hint={`${s.headline.yearAdmissions} new this year`}
          icon={GraduationCapIcon}
          sparkData={s.admissionsTrend.map((a) => a.value)}
          tone="indigo"
        />
        <KpiCard
          label="Active staff"
          value={s.headline.staffActive}
          hint={`${s.headline.staffOnLeave} on leave today`}
          icon={UsersIcon}
          tone="emerald"
        />
        <KpiCard
          label="Today's attendance"
          value={`${s.todayAttendance.pct}%`}
          hint={`${s.todayAttendance.present + s.todayAttendance.late} / ${s.todayAttendance.marked || "—"} marked`}
          icon={ClipboardListIcon}
          sparkData={s.attendanceTrend.map((a) => a.pct)}
          tone="cyan"
        />
        <KpiCard
          label="Payroll this month"
          value={formatINR(s.payroll.totalPaise)}
          hint={`${formatINR(s.payroll.paidPaise)} paid · ${s.payroll.count} payslips`}
          icon={BanknoteIcon}
          sparkData={s.payrollTrend.map((p) => p.value)}
          tone="amber"
        />
      </div>

      {/* ── KPI row 2 — secondary stats ────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        <MiniStat label="Classes" value={s.headline.classesCount} icon={SchoolIcon} />
        <MiniStat label="Sections" value={s.headline.sectionsThisYear} icon={ClipboardListIcon} />
        <MiniStat label="Subjects" value={s.headline.subjectsCount} icon={BookOpenIcon} />
        <MiniStat label="Departments" value={s.headline.departmentsCount} icon={BuildingIcon} />
        <MiniStat label="Alumni" value={s.headline.studentsAlumni} icon={TrendingUpIcon} />
        <MiniStat label="Left students" value={s.headline.studentsLeft} icon={UserMinusIcon} />
        <MiniStat label="Left staff" value={s.headline.staffLeft} icon={UserMinusIcon} />
      </div>

      {/* ── Charts row: attendance trend + class-wise strength ────────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Attendance trend</h2>
                <p className="text-xs text-muted-foreground">Last 30 days · % present + late</p>
              </div>
              <Badge variant="secondary">30d</Badge>
            </div>
            <LineChart
              labels={s.attendanceTrend.map((a) => a.label)}
              yFormat="percent"
              height={220}
              series={[
                { label: "Attendance %", color: "#e85002", values: s.attendanceTrend.map((a) => a.pct) },
              ]}
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h2 className="text-sm font-semibold">Class-wise strength</h2>
              <p className="text-xs text-muted-foreground">Enrolled per class · {s.activeYear?.name}</p>
            </div>
            {s.classStrength.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No enrollments yet</p>
            ) : (
              <HorizontalBars data={s.classStrength.map((c) => ({ label: c.label, value: c.value }))} color="#e85002" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Charts row 2: payroll trend + admissions trend ────────────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h2 className="text-sm font-semibold">Payroll — last 6 months</h2>
              <p className="text-xs text-muted-foreground">Total net pay per month (₹)</p>
            </div>
            <BarChart
              data={s.payrollTrend}
              height={200}
              yFormat="currency-k"
              defaultColor="#e85002"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h2 className="text-sm font-semibold">Admissions — last 12 months</h2>
              <p className="text-xs text-muted-foreground">New student records created per month</p>
            </div>
            <BarChart
              data={s.admissionsTrend}
              height={200}
              yFormat="number"
              defaultColor="#c10801"
            />
          </CardContent>
        </Card>
      </div>

      {/* ── Donuts row: today attendance + gender + staff dept ────────────── */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h2 className="text-sm font-semibold">Today&apos;s attendance</h2>
              <p className="text-xs text-muted-foreground">Of {s.todayAttendance.marked || 0} marked</p>
            </div>
            <DonutChart
              size={150}
              centerValue={`${s.todayAttendance.pct}%`}
              centerLabel="present"
              data={[
                { label: "Present", value: s.todayAttendance.present, color: "#10b981" },
                { label: "Late",    value: s.todayAttendance.late,    color: "#f59e0b" },
                { label: "Absent",  value: s.todayAttendance.absent,  color: "#ef4444" },
                { label: "Excused", value: s.todayAttendance.excused, color: "#a855f7" },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h2 className="text-sm font-semibold">Gender split</h2>
              <p className="text-xs text-muted-foreground">Active students</p>
            </div>
            <DonutChart
              size={150}
              centerValue={totalStudents}
              centerLabel="students"
              data={[
                { label: "Male",   value: s.headline.studentsMale,   color: "#3b82f6" },
                { label: "Female", value: s.headline.studentsFemale, color: "#ec4899" },
                { label: "Other",  value: Math.max(0, totalStudents - s.headline.studentsMale - s.headline.studentsFemale), color: "#a855f7" },
              ]}
            />
            <p className="text-[11px] text-muted-foreground">
              M {malePct}% · F {femalePct}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h2 className="text-sm font-semibold">Staff by department</h2>
              <p className="text-xs text-muted-foreground">{s.headline.staffActive} active staff</p>
            </div>
            {s.staffByDept.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No departments yet</p>
            ) : (
              <DonutChart
                size={150}
                centerValue={s.headline.staffActive}
                centerLabel="staff"
                data={s.staffByDept}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Today operations row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <OpCard label="Punches IN" value={s.today.punchesIn} icon={FingerprintIcon} color="text-emerald-600" />
        <OpCard label="Punches OUT" value={s.today.punchesOut} icon={FingerprintIcon} color="text-rose-600" />
        <OpCard label="Staff on leave" value={s.today.leaves} icon={PalmtreeIcon} color="text-amber-600" />
        <OpCard label="Exit passes" value={s.today.exitPasses} icon={DoorOpenIcon} color="text-violet-600" />
        <OpCard label="New inquiries" value={s.today.inquiries} icon={ClipboardListIcon} color="text-cyan-600" />
      </div>

      {/* ── Pending review queues ────────────────────────────────────────── */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Pending review</h2>
              <p className="text-xs text-muted-foreground">Items awaiting your decision</p>
            </div>
            <AlertCircleIcon className="size-4 text-amber-500" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <PendingCard label="Staff leave" value={s.pending.leaves} href="/admin/staff/leave/applications" />
            <PendingCard label="Student inquiries" value={s.pending.inquiries} href="/admin/reception/inquiry?status=NEW" />
            <PendingCard label="New feedback" value={s.pending.feedback} href="/admin/reception/feedback?status=NEW" />
            <PendingCard label="Exit passes" value={s.pending.exitPasses} href="/admin/students/exit-pass" />
          </div>
        </CardContent>
      </Card>

      {/* ── Fees + Payroll status + Birthdays ────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Fees</h2>
                <p className="text-xs text-muted-foreground">This month + total outstanding</p>
              </div>
              <ReceiptIndianRupeeIcon className="size-4 text-emerald-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Collected (mo)</p>
                <p className="text-xl font-semibold tabular-nums text-emerald-600">{formatINR(s.fees.paidThisMonthPaise)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Outstanding</p>
                <p className="text-xl font-semibold tabular-nums text-rose-600">{formatINR(s.fees.pendingPaise)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Payroll status</h2>
                <p className="text-xs text-muted-foreground">This month payslips</p>
              </div>
              <ProgressRing
                value={s.payroll.byStatus.PAID}
                max={Math.max(1, s.payroll.count)}
                size={56}
                thickness={6}
                color="#10b981"
              />
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <PayCount label="Draft" value={s.payroll.byStatus.DRAFT} color="bg-zinc-500" />
              <PayCount label="Approved" value={s.payroll.byStatus.APPROVED} color="bg-blue-500" />
              <PayCount label="Paid" value={s.payroll.byStatus.PAID} color="bg-emerald-500" />
              <PayCount label="Cancel" value={s.payroll.byStatus.CANCELLED} color="bg-rose-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <CakeIcon className="size-4" /> Today&apos;s birthdays
                </h2>
                <p className="text-xs text-muted-foreground">{s.birthdays.length} celebrant{s.birthdays.length === 1 ? "" : "s"}</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/students/birthdays">All →</Link>
              </Button>
            </div>
            {s.birthdays.length === 0 ? (
              <p className="text-xs text-muted-foreground">No birthdays today.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {s.birthdays.map((b) => {
                  const name = `${b.firstName} ${b.lastName}`;
                  return (
                    <div key={b.id} className="flex items-center gap-2 rounded-full border border-border bg-background px-2 py-1 text-[11px]">
                      <Avatar className="size-5">
                        {b.photoUrl ? <AvatarImage src={b.photoUrl} alt={name} /> : null}
                        <AvatarFallback className="text-[8px]">{initials(name)}</AvatarFallback>
                      </Avatar>
                      🎂 {name}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Activity feed + Quick actions ────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Recent activity</h2>
                <p className="text-xs text-muted-foreground">From the audit log</p>
              </div>
              <Badge variant="secondary">{s.recentActivity.length} latest</Badge>
            </div>
            {s.recentActivity.length === 0 ? (
              <div className="mt-4">
                <EmptyState title="Nothing yet" description="Activity will appear here." />
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {s.recentActivity.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{a.action}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {a.entity}
                        {a.actorName ? ` · by ${a.actorName}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Quick actions</h2>
            <div className="grid grid-cols-1 gap-2">
              <QuickAction href="/admin/students" label="Add student" icon={GraduationCapIcon} />
              <QuickAction href="/admin/staff" label="Add staff" icon={UsersIcon} />
              <QuickAction href="/admin/payroll/pay" label="Run payroll" icon={BanknoteIcon} />
              <QuickAction href="/admin/reception/inquiry" label="Log inquiry" icon={MessageSquareIcon} />
              <QuickAction href="/admin/students/lecture-attendance" label="Lecture attendance" icon={ClipboardListIcon} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Small presentational helpers ────────────────────────────────────────

type KpiTone = "indigo" | "emerald" | "cyan" | "amber" | "rose" | "violet";

/**
 * Plain white cards with a small tinted icon chip — the standard
 * SaaS-dashboard look. No gradients, no glow, no dark surface; just a clean
 * white card with dark text, a faint coloured icon tile on the right, and
 * the sparkline drawn in the tone's accent colour. Easy to scan and matches
 * the rest of the warm-cream surface palette.
 */
const TONE_STYLES: Record<KpiTone, {
  iconBg: string;
  iconFg: string;
  spark: string;
}> = {
  indigo:  { iconBg: "bg-indigo-50",  iconFg: "text-indigo-600",  spark: "#4f46e5" },
  emerald: { iconBg: "bg-emerald-50", iconFg: "text-emerald-600", spark: "#059669" },
  cyan:    { iconBg: "bg-cyan-50",    iconFg: "text-cyan-600",    spark: "#0891b2" },
  amber:   { iconBg: "bg-amber-50",   iconFg: "text-amber-600",   spark: "#d97706" },
  rose:    { iconBg: "bg-rose-50",    iconFg: "text-rose-600",    spark: "#e11d48" },
  violet:  { iconBg: "bg-violet-50",  iconFg: "text-violet-600",  spark: "#7c3aed" },
};

function KpiCard({
  label, value, hint, icon: Icon, sparkData, tone = "indigo",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  sparkData?: number[];
  tone?: KpiTone;
}) {
  const t = TONE_STYLES[tone];
  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {value}
            </p>
            {hint ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
            ) : null}
          </div>
          <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${t.iconBg} ${t.iconFg}`}>
            <Icon className="size-4" />
          </div>
        </div>
        {sparkData && sparkData.length > 0 ? (
          <div style={{ color: t.spark }}>
            <Sparkline data={sparkData} width={240} height={36} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function MiniStat({ label, value, icon: Icon }: { label: string; value: number; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-2 p-3">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Icon className="size-3.5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="text-base font-semibold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function OpCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 p-3">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <Icon className={`size-3.5 ${color}`} />
        </div>
        <p className="text-xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}

function PendingCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-lg border border-border bg-card p-3 text-sm transition-colors hover:bg-accent"
    >
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-2xl font-semibold tabular-nums ${value > 0 ? "text-amber-600" : ""}`}>{value}</p>
      </div>
      <ArrowRightIcon className="size-4 text-muted-foreground" />
    </Link>
  );
}

function PayCount({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-md border border-border p-2">
      <div className="flex items-center justify-center gap-1.5">
        <span className={`inline-block size-1.5 rounded-full ${color}`} />
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      </div>
      <p className="mt-0.5 text-base font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function QuickAction({ href, label, icon: Icon }: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Button variant="outline" className="justify-start" asChild>
      <Link href={href}>
        <Icon className="size-4" />
        {label}
      </Link>
    </Button>
  );
}
