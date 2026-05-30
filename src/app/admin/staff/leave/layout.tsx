"use client";

import {
  InboxIcon,
  ListIcon,
  SlidersHorizontalIcon,
  ScaleIcon,
  WalletIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/staff/leave", label: "Applications", icon: InboxIcon, exact: true },
  { href: "/admin/staff/leave/types", label: "Leave types", icon: ListIcon },
  { href: "/admin/staff/leave/rules", label: "Rules", icon: SlidersHorizontalIcon },
  { href: "/admin/staff/leave/assign", label: "Assign quotas", icon: ScaleIcon },
  { href: "/admin/staff/leave/balance", label: "Balances", icon: WalletIcon },
];

export default function LeaveSectionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
