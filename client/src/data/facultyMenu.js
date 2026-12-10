import {
  LayoutDashboard,
  User,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  FolderOpen,
  CalendarDays,
  Bell,
  Bot,
  Settings,
} from "lucide-react";

export default [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/faculty/dashboard",
  },
  {
    title: "My Profile",
    icon: User,
    path: "/faculty/profile",
  },
  {
    title: "My Courses",
    icon: BookOpen,
    path: "/faculty/courses",
  },
  {
    title: "Attendance",
    icon: CalendarCheck,
    path: "/faculty/attendance",
  },
  {
    title: "Student Marks",
    icon: GraduationCap,
    path: "/faculty/marks",
  },
  {
    title: "Assignments",
    icon: ClipboardList,
    path: "/faculty/assignments",
  },
  {
    title: "Study Materials",
    icon: FolderOpen,
    path: "/faculty/materials",
  },
  {
    title: "Timetable",
    icon: CalendarDays,
    path: "/faculty/timetable",
  },
  {
    title: "Notices",
    icon: Bell,
    path: "/faculty/notices",
  },
  {
    title: "AI Assistant",
    icon: Bot,
    path: "/faculty/ai",
  },
  {
    title: "Settings",
    icon: Settings,
    path: "/faculty/settings",
  },
];