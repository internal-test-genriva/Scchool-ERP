"use client";

import { ScrollTextIcon, HelpCircleIcon, ListChecksIcon } from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/exam/syllabus",      label: "Syllabus",      icon: ScrollTextIcon },
  { href: "/admin/exam/question-bank", label: "Question Bank", icon: HelpCircleIcon },
  { href: "/admin/exam/test",          label: "Test",          icon: ListChecksIcon },
];

export default function ExamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
