import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  ClipboardCheck,
  BarChart3,
  IndianRupee,
  Library,
  Bell,
  Briefcase,
  Bot,
  Settings,
  MessageSquare,
} from "lucide-react";

const adminMenu = [
  {
    title: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Inquiries",
    path: "/admin/inquiries",
    icon: MessageSquare,
  },
  {
    title: "Students",
    path: "/admin/students",
    icon: Users,
  },
  {
    title: "Faculty",
    path: "/admin/faculty",
    icon: GraduationCap,
  },
  {
    title: "Departments",
    path: "/admin/departments",
    icon: Building2,
  },
  {
    title: "Courses",
    path: "/admin/courses",
    icon: BookOpen,
  },
  {
    title: "Attendance",
    path: "/admin/attendance",
    icon: ClipboardCheck,
  },
  {
    title: "Results",
    path: "/admin/results",
    icon: BarChart3,
  },
  {
    title: "Fees",
    path: "/admin/fees",
    icon: IndianRupee,
  },
  {
    title: "Library",
    path: "/admin/library",
    icon: Library,
  },
  {
    title: "Notices",
    path: "/admin/notices",
    icon: Bell,
  },
  {
    title: "Placements",
    path: "/admin/placements",
    icon: Briefcase,
  },
  {
    title: "AI Analytics",
    path: "/admin/ai",
    icon: Bot,
  },
  {
    title: "Settings",
    path: "/admin/settings",
    icon: Settings,
  },
];

export default adminMenu;
