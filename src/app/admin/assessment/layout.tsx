"use client";

import { TrophyIcon, MedalIcon, ContactRoundIcon } from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/assessment/achievement", label: "Achievement", icon: TrophyIcon },
  { href: "/admin/assessment/appreciation", label: "Appreciation", icon: MedalIcon },
  { href: "/admin/assessment/remark",       label: "Remark",       icon: ContactRoundIcon },
];

export default function AssessmentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
