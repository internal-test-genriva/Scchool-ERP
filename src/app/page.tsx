import Link from "next/link";
import { ShieldCheckIcon, BookOpenIcon, UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";

const portals = [
  { label: "Admin", description: "Run the school office" },
  { label: "Teacher", description: "Daily attendance & marks" },
  { label: "Student", description: "Timetable & marks" },
  { label: "Parent", description: "Fees & updates" },
];

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16 sm:py-24">
      <main className="w-full max-w-3xl">
        <div className="flex items-center gap-3">
          <BrandLogo size={40} priority className="rounded-lg" />
          <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
            School ERP
          </p>
        </div>

        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
          One system for your whole school.
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground">
          Students, staff, attendance, fees, exams, timetables, and parent
          communication — beautifully organized in a single dashboard.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="https://github.com" target="_blank">View source</Link>
          </Button>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {portals.map((p) => (
            <div
              key={p.label}
              className="rounded-lg border border-border bg-card p-4"
            >
              <p className="text-sm font-medium">{p.label}</p>
              <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <Feature icon={UsersIcon} title="Production CRUD" body="Students, staff, classes, sections with audit logging." />
          <Feature icon={BookOpenIcon} title="Role-based portals" body="Admin, teacher, student, parent — all in one app." />
          <Feature icon={ShieldCheckIcon} title="Secure by default" body="Auth.js sessions and per-route role guards." />
        </div>
      </main>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof UsersIcon;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{body}</p>
    </div>
  );
}
