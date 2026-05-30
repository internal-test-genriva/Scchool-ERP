import {
  type LucideIcon,
  LayoutDashboardIcon,
  UsersIcon,
  GraduationCapIcon,
  SchoolIcon,
  CalendarDaysIcon,
  ClipboardListIcon,
  ReceiptIndianRupeeIcon,
  FileTextIcon,
  MegaphoneIcon,
  BookOpenIcon,
  SettingsIcon,
  CalendarIcon,
  PencilLineIcon,
  HomeIcon,
  WalletIcon,
  MessageSquareIcon,
  BookMarkedIcon,
  BellIcon,
  PalmtreeIcon,
  FingerprintIcon,
  BanknoteIcon,
  ConciergeBellIcon,
  GraduationCapIcon as LmsBookIcon,
  PlayIcon,
  VideoIcon,
  LibraryIcon,
  TrophyIcon,
  MedalIcon,
  ContactRoundIcon,
  ListChecksIcon,
  HelpCircleIcon,
  ScrollTextIcon,
  BarChart3Icon,
  LayersIcon,
  ActivityIcon,
  HashIcon,
  SquareCheckIcon,
  FileUpIcon,
  SlidersHorizontalIcon,
  UserCheckIcon,
  PieChartIcon,
  PartyPopperIcon,
  SunIcon,
  CalendarRangeIcon,
  CalendarCheck2Icon,
  CameraIcon,
  NotebookPenIcon,
} from "lucide-react";

export type Role = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type NavGroup = {
  label?: string;
  items: NavItem[];
};

export const navByRole: Record<
  Role,
  { title: string; groups: NavGroup[] }
> = {
  ADMIN: {
    title: "Admin",
    groups: [
      {
        items: [
          { href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon },
        ],
      },
      {
        label: "Academics",
        items: [
          { href: "/admin/academic-years", label: "Academic years", icon: CalendarIcon },
          { href: "/admin/classes", label: "Classes & sections", icon: SchoolIcon },
          { href: "/admin/subjects", label: "Subjects", icon: BookOpenIcon },
          { href: "/admin/timetable", label: "Timetable", icon: CalendarDaysIcon },
        ],
      },
      {
        label: "People",
        items: [
          { href: "/admin/students", label: "Students", icon: GraduationCapIcon },
          { href: "/admin/staff", label: "Staff", icon: UsersIcon },
        ],
      },
      {
        label: "Operations",
        items: [
          { href: "/admin/attendance", label: "Attendance", icon: ClipboardListIcon },
          { href: "/admin/fees", label: "Fees", icon: ReceiptIndianRupeeIcon },
          { href: "/admin/notices", label: "Notices", icon: MegaphoneIcon },
          // /admin/exams was removed in cleanup Step 3 — the Result group
          // below is the canonical exam/marks surface (Exam Activity →
          // Mark Entry → Result View → Student Result → Analysis).
        ],
      },
      {
        label: "Finance",
        items: [
          { href: "/admin/payroll", label: "Payroll", icon: BanknoteIcon },
        ],
      },
      {
        label: "Reception Desk",
        items: [
          { href: "/admin/reception", label: "Reception", icon: ConciergeBellIcon },
        ],
      },
      {
        label: "LMS",
        items: [
          { href: "/admin/lms/study-material", label: "Study Material", icon: LibraryIcon },
          { href: "/admin/lms/homework", label: "Homework", icon: BookMarkedIcon },
          { href: "/admin/lms/e-learning", label: "E-Learning", icon: PlayIcon },
          { href: "/admin/lms/live-class", label: "Live Class", icon: VideoIcon },
        ],
      },
      {
        label: "Assessment",
        items: [
          { href: "/admin/assessment/achievement", label: "Achievement", icon: TrophyIcon },
          { href: "/admin/assessment/appreciation", label: "Appreciation", icon: MedalIcon },
          { href: "/admin/assessment/remark", label: "Remark", icon: ContactRoundIcon },
        ],
      },
      {
        label: "Exam",
        items: [
          { href: "/admin/exam/syllabus", label: "Syllabus", icon: ScrollTextIcon },
          { href: "/admin/exam/question-bank", label: "Question Bank", icon: HelpCircleIcon },
          { href: "/admin/exam/test", label: "Test", icon: ListChecksIcon },
        ],
      },
      {
        label: "Result",
        items: [
          { href: "/admin/result", label: "Dashboard", icon: LayoutDashboardIcon },
          { href: "/admin/result/exam-pattern", label: "Exam Pattern", icon: LayersIcon },
          { href: "/admin/result/type-of-exam", label: "Type Of Exam", icon: ActivityIcon },
          { href: "/admin/result/exam-activity", label: "Exam Activity", icon: BarChart3Icon },
          { href: "/admin/result/mark-entry", label: "Mark Entry", icon: HashIcon },
          { href: "/admin/result/result-view", label: "Result View", icon: SquareCheckIcon },
          { href: "/admin/result/result-upload", label: "Result Upload", icon: FileUpIcon },
          { href: "/admin/result/setting", label: "Setting", icon: SettingsIcon },
          { href: "/admin/result/configuration", label: "Result Configuration", icon: SlidersHorizontalIcon },
          { href: "/admin/result/student-result", label: "Student Result", icon: UserCheckIcon },
          { href: "/admin/result/analysis", label: "Result Analysis", icon: PieChartIcon },
        ],
      },
      {
        label: "Schedule",
        items: [
          { href: "/admin/schedule/event",             label: "Event",             icon: PartyPopperIcon },
          { href: "/admin/schedule/holidays",          label: "Holidays",          icon: SunIcon },
          { href: "/admin/schedule/exam-calendar",     label: "Exam Calendar",     icon: CalendarRangeIcon },
          { href: "/admin/schedule/academic-calendar", label: "Academic Calendar", icon: CalendarCheck2Icon },
          { href: "/admin/schedule/timetable-photo",   label: "Time Table (Photo)", icon: CameraIcon },
          { href: "/admin/schedule/work-diary",        label: "Work Diary",        icon: NotebookPenIcon },
        ],
      },
      {
        label: "System",
        items: [
          { href: "/admin/reports", label: "Reports", icon: FileTextIcon },
          { href: "/admin/settings", label: "Settings", icon: SettingsIcon },
        ],
      },
    ],
  },
  TEACHER: {
    title: "Teacher",
    groups: [
      {
        items: [
          { href: "/teacher", label: "Dashboard", icon: LayoutDashboardIcon },
          { href: "/teacher/timetable", label: "My timetable", icon: CalendarDaysIcon },
          { href: "/teacher/attendance", label: "Attendance", icon: ClipboardListIcon },
          { href: "/teacher/punch", label: "Punch in/out", icon: FingerprintIcon },
          { href: "/teacher/marks", label: "Marks entry", icon: PencilLineIcon },
          { href: "/teacher/homework", label: "Homework", icon: BookMarkedIcon },
          { href: "/teacher/leave", label: "My leave", icon: PalmtreeIcon },
          { href: "/teacher/notices", label: "Notices", icon: MegaphoneIcon },
        ],
      },
    ],
  },
  STUDENT: {
    title: "Student",
    groups: [
      {
        items: [
          { href: "/student", label: "Dashboard", icon: HomeIcon },
          { href: "/student/timetable", label: "Timetable", icon: CalendarDaysIcon },
          { href: "/student/attendance", label: "Attendance", icon: ClipboardListIcon },
          { href: "/student/homework", label: "Homework", icon: BookMarkedIcon },
          { href: "/student/exams", label: "Exams", icon: PencilLineIcon },
          { href: "/student/fees", label: "Fees", icon: WalletIcon },
          { href: "/student/notices", label: "Notices", icon: BellIcon },
        ],
      },
    ],
  },
  PARENT: {
    title: "Parent",
    groups: [
      {
        items: [
          { href: "/parent", label: "Dashboard", icon: HomeIcon },
          { href: "/parent/attendance", label: "Attendance", icon: ClipboardListIcon },
          { href: "/parent/exams", label: "Exams", icon: PencilLineIcon },
          { href: "/parent/fees", label: "Fees & payments", icon: WalletIcon },
          { href: "/parent/homework", label: "Homework", icon: BookMarkedIcon },
          { href: "/parent/messages", label: "Messages", icon: MessageSquareIcon },
          { href: "/parent/notices", label: "Notices", icon: BellIcon },
        ],
      },
    ],
  },
};
