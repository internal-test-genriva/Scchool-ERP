"use client";

import {
  ClipboardListIcon,
  MessageSquareIcon,
  StarIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/reception/inquiry", label: "Inquiry", icon: ClipboardListIcon },
  { href: "/admin/reception/feedback", label: "Feedback", icon: MessageSquareIcon },
  { href: "/admin/reception/testimonial", label: "Testimonial", icon: StarIcon },
];

export default function ReceptionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
