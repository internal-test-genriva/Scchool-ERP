"use client";

import {
  GraduationCapIcon,
  ClipboardListIcon,
  ClockIcon,
  UserMinusIcon,
  BookOpenIcon,
  BusIcon,
  ArrowRightLeftIcon,
  HashIcon,
  IdCardIcon,
  FileBadgeIcon,
  PalmtreeIcon,
  DoorOpenIcon,
  CakeIcon,
  HeartHandshakeIcon,
  MegaphoneIcon,
  UploadIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/students", label: "Directory", icon: GraduationCapIcon, exact: true },
  { href: "/admin/students/attendance", label: "Attendance", icon: ClipboardListIcon },
  { href: "/admin/students/lecture-attendance", label: "Lecture", icon: ClockIcon },
  { href: "/admin/students/subjects", label: "Subjects", icon: BookOpenIcon },
  { href: "/admin/students/roll-numbers", label: "Roll numbers", icon: HashIcon },
  { href: "/admin/students/transfer", label: "Transfer", icon: ArrowRightLeftIcon },
  { href: "/admin/students/transport", label: "Transport", icon: BusIcon },
  { href: "/admin/students/leave", label: "Leave", icon: PalmtreeIcon },
  { href: "/admin/students/exit-pass", label: "Exit pass", icon: DoorOpenIcon },
  { href: "/admin/students/counselling", label: "Counselling", icon: HeartHandshakeIcon },
  { href: "/admin/students/birthdays", label: "Birthdays", icon: CakeIcon },
  { href: "/admin/students/communication", label: "Communicate", icon: MegaphoneIcon },
  { href: "/admin/students/certificates", label: "Certificates", icon: FileBadgeIcon },
  { href: "/admin/students/id-cards", label: "ID Cards", icon: IdCardIcon },
  { href: "/admin/students/left", label: "Left", icon: UserMinusIcon },
  { href: "/admin/students/import", label: "Bulk import", icon: UploadIcon },
];

export default function StudentSectionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
