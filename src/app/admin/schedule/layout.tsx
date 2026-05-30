"use client";

import {
  PartyPopperIcon, SunIcon, CalendarRangeIcon, CalendarCheck2Icon, CameraIcon, NotebookPenIcon,
} from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

const items = [
  { href: "/admin/schedule/event",             label: "Event",             icon: PartyPopperIcon },
  { href: "/admin/schedule/holidays",          label: "Holidays",          icon: SunIcon },
  { href: "/admin/schedule/exam-calendar",     label: "Exam Calendar",     icon: CalendarRangeIcon },
  { href: "/admin/schedule/academic-calendar", label: "Academic Calendar", icon: CalendarCheck2Icon },
  { href: "/admin/schedule/timetable-photo",   label: "Time Table (Photo)", icon: CameraIcon },
  { href: "/admin/schedule/work-diary",        label: "Work Diary",        icon: NotebookPenIcon },
];

export default function ScheduleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SubNav items={items} />
      {children}
    </div>
  );
}
