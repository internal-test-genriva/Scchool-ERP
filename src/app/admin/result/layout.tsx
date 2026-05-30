"use client";

import {
  LayoutDashboardIcon,
  LayersIcon,
  ActivityIcon,
  BarChart3Icon,
  HashIcon,
  SquareCheckIcon,
  FileUpIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  UserCheckIcon,
  PieChartIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/result",                  label: "Dashboard",            icon: LayoutDashboardIcon },
  { href: "/admin/result/exam-pattern",     label: "Exam Pattern",         icon: LayersIcon },
  { href: "/admin/result/type-of-exam",     label: "Type Of Exam",         icon: ActivityIcon },
  { href: "/admin/result/exam-activity",    label: "Exam Activity",        icon: BarChart3Icon },
  { href: "/admin/result/mark-entry",       label: "Mark Entry",           icon: HashIcon },
  { href: "/admin/result/result-view",      label: "Result View",          icon: SquareCheckIcon },
  { href: "/admin/result/result-upload",    label: "Result Upload",        icon: FileUpIcon },
  { href: "/admin/result/setting",          label: "Setting",              icon: SettingsIcon },
  { href: "/admin/result/configuration",    label: "Result Configuration", icon: SlidersHorizontalIcon },
  { href: "/admin/result/student-result",   label: "Student Result",       icon: UserCheckIcon },
  { href: "/admin/result/analysis",         label: "Result Analysis",      icon: PieChartIcon },
];

export default function ResultLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
