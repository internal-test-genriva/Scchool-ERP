"use client";

import {
  LayoutDashboardIcon,
  ListIcon,
  ScaleIcon,
  FileStackIcon,
  UserCogIcon,
  SettingsIcon,
  WalletIcon,
  ZapIcon,
  FileTextIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/payroll", label: "Dashboard", icon: LayoutDashboardIcon, exact: true },
  { href: "/admin/payroll/components", label: "Salary Components", icon: ListIcon },
  { href: "/admin/payroll/statutory", label: "Statutory Deductions", icon: ScaleIcon },
  { href: "/admin/payroll/templates", label: "Salary Templates", icon: FileStackIcon },
  { href: "/admin/payroll/details", label: "Salary Details", icon: UserCogIcon },
  { href: "/admin/payroll/configuration", label: "Salary Configuration", icon: SettingsIcon },
  { href: "/admin/payroll/pay", label: "Salary Pay", icon: WalletIcon },
  { href: "/admin/payroll/direct", label: "Direct Salary Pay", icon: ZapIcon },
  { href: "/admin/payroll/reports", label: "Payroll Reports", icon: FileTextIcon },
];

export default function PayrollSectionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
