"use client";

import {
  UsersIcon,
  BuildingIcon,
  CalendarCheckIcon,
  WalletIcon,
  TrendingUpIcon,
  ShieldCheckIcon,
  UploadIcon,
  PalmtreeIcon,
  LandmarkIcon,
  SlidersHorizontalIcon,
  UserMinusIcon,
  CalendarDaysIcon,
  ClockIcon,
  FingerprintIcon,
  BriefcaseIcon,
  ClipboardListIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/staff", label: "Directory", icon: UsersIcon, exact: true },
  { href: "/admin/staff/departments", label: "Departments", icon: BuildingIcon },
  { href: "/admin/staff/workday", label: "Workday", icon: CalendarDaysIcon },
  { href: "/admin/staff/shifts", label: "Shifts", icon: ClockIcon },
  { href: "/admin/staff/attendance", label: "Attendance", icon: CalendarCheckIcon },
  { href: "/admin/staff/punches", label: "Punches", icon: FingerprintIcon },
  { href: "/admin/staff/leave", label: "Leave", icon: PalmtreeIcon },
  { href: "/admin/staff/duties", label: "Duties", icon: ClipboardListIcon },
  { href: "/admin/staff/payroll", label: "Payroll", icon: WalletIcon },
  { href: "/admin/staff/loans", label: "Loans", icon: LandmarkIcon },
  { href: "/admin/staff/adjustments", label: "Adjustments", icon: SlidersHorizontalIcon },
  { href: "/admin/staff/performance", label: "Performance", icon: TrendingUpIcon },
  { href: "/admin/staff/career", label: "Career", icon: BriefcaseIcon },
  { href: "/admin/staff/left", label: "Left", icon: UserMinusIcon },
  { href: "/admin/staff/roles", label: "Roles", icon: ShieldCheckIcon },
  { href: "/admin/staff/import", label: "Import", icon: UploadIcon },
];

export default function StaffSectionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
