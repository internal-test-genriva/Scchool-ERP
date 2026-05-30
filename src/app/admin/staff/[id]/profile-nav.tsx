"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  UserIcon,
  ShieldCheckIcon,
  BookOpenIcon,
  WalletIcon,
  GraduationCapIcon,
  UsersIcon,
  AwardIcon,
  BriefcaseIcon,
  BusIcon,
  FileIcon,
  LayoutDashboardIcon,
  MonitorIcon,
  LockIcon,
  CalendarCheckIcon,
  PalmtreeIcon,
  TrendingUpIcon,
  HistoryIcon,
  LandmarkIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Nav definition lives here (client) so we can use icon component references
// without crossing the server→client serialisation boundary.
const NAV_GROUPS: {
  title: string;
  tabs: { id: string; label: string; icon: LucideIcon }[];
}[] = [
  {
    title: "Profile",
    tabs: [
      { id: "general",   label: "General details",            icon: UserIcon },
      { id: "family",    label: "Family details",             icon: UsersIcon },
      { id: "qual",      label: "Educational qualifications", icon: GraduationCapIcon },
      { id: "exam",      label: "Competitive exam",           icon: AwardIcon },
      { id: "exp",       label: "Experience",                 icon: BriefcaseIcon },
      { id: "bank",      label: "Bank accounts",              icon: LandmarkIcon },
      { id: "documents", label: "Document upload",            icon: FileIcon },
    ],
  },
  {
    title: "Work",
    tabs: [
      { id: "subjects",  label: "Subject allocation", icon: BookOpenIcon },
      { id: "academic",  label: "Academic summary",   icon: LayoutDashboardIcon },
      { id: "salary",    label: "Salary details",     icon: WalletIcon },
      { id: "transport", label: "Transport",          icon: BusIcon },
    ],
  },
  {
    title: "Operations",
    tabs: [
      { id: "attendance",  label: "Attendance",  icon: CalendarCheckIcon },
      { id: "leave",       label: "Leave",       icon: PalmtreeIcon },
      { id: "payroll",     label: "Payroll",     icon: WalletIcon },
      { id: "loans",       label: "Loans & advances", icon: LandmarkIcon },
      { id: "adjustments", label: "Adjustments", icon: BriefcaseIcon },
      { id: "performance", label: "Performance", icon: TrendingUpIcon },
    ],
  },
  {
    title: "System",
    tabs: [
      { id: "permissions", label: "Role & permission", icon: ShieldCheckIcon },
      { id: "devices",     label: "Devices",           icon: MonitorIcon },
      { id: "security",    label: "Security",          icon: LockIcon },
      { id: "activity",    label: "Activity",          icon: HistoryIcon },
    ],
  },
];

export function ProfileNav({
  staffId,
  defaultTabId = "general",
}: {
  staffId: string;
  defaultTabId?: string;
}) {
  const search = useSearchParams();
  const current = search.get("tab") ?? defaultTabId;

  function href(tabId: string) {
    const params = new URLSearchParams(search.toString());
    params.set("tab", tabId);
    return `/admin/staff/${staffId}?${params.toString()}`;
  }

  return (
    <aside className="w-full shrink-0 lg:w-64">
      <nav className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-5 overflow-y-auto pr-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            <ul className="mt-1.5 space-y-0.5">
              {group.tabs.map((tab) => {
                const Icon = tab.icon;
                const active = current === tab.id;
                return (
                  <li key={tab.id}>
                    <Link
                      href={href(tab.id)}
                      scroll={false}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
