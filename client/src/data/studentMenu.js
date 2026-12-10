import {
  LayoutDashboard,
  User,
  CalendarCheck,
  BookOpen,
  ClipboardList,
  BarChart3,
  CalendarDays,
  CreditCard,
  Library,
  Bell,
  Bot,
  Settings,
} from "lucide-react";

export default [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/student/dashboard",
  },
  {
    title: "My Profile",
    icon: User,
    path: "/student/profile",
  },
  {
    title: "Attendance",
    icon: CalendarCheck,
    path: "/student/attendance",
  },
  {
    title: "Courses",
    icon: BookOpen,
    path: "/student/courses",
  },
  {
    title: "Assignments",
    icon: ClipboardList,
    path: "/student/assignments",
  },
  {
    title: "Results",
    icon: BarChart3,
    path: "/student/results",
  },
  {
    title: "Timetable",
    icon: CalendarDays,
    path: "/student/timetable",
  },
  {
    title: "Fees",
    icon: CreditCard,
    path: "/student/fees",
  },
  {
    title: "Library",
    icon: Library,
    path: "/student/library",
  },
  {
    title: "Notices",
    icon: Bell,
    path: "/student/notices",
  },
  {
    title: "AI Assistant",
    icon: Bot,
    path: "/student/ai",
  },
  {
    title: "Settings",
    icon: Settings,
    path: "/student/settings",
  },
];