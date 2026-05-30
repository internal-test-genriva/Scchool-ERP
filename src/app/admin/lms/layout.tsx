"use client";

import { LibraryIcon, BookMarkedIcon, PlayIcon, VideoIcon } from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/lms/study-material", label: "Study Material", icon: LibraryIcon },
  { href: "/admin/lms/homework",       label: "Homework",       icon: BookMarkedIcon },
  { href: "/admin/lms/e-learning",     label: "E-Learning",     icon: PlayIcon },
  { href: "/admin/lms/live-class",     label: "Live Class",     icon: VideoIcon },
];

export default function LmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
