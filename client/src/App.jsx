import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { API_BASE_URL } from "./services/api";

// Layouts
import MainLayout from "./layouts/MainLayout";
import StudentLayout from "./layouts/StudentLayout";
import FacultyLayout from "./layouts/FacultyLayout";
import AdminLayout from "./layouts/AdminLayout";

// Public Pages
import Home from "./pages/Home/Home";
import Login from "./pages/auth/Login";
import About from "./pages/About/About";
import Departments from "./pages/Departments/Departments";
import DepartmentDetails from "./pages/Departments/DepartmentDetails";
import Admissions from "./pages/Admissions/Admissions";
import Placements from "./pages/Placements/Placements";
import Contact from "./pages/Contact/Contact";
import ForgotPassword from "./components/auth/ForgotPassword";
import ProtectedRoute from "./components/ProtectedRoute";

// Student Pages
import Dashboard from "./pages/student/Dashboard";
import Profile from "./pages/student/Profile";
import Attendance from "./pages/student/Attendance";
import Courses from "./pages/student/Courses";
import CourseDetails from "./pages/student/CourseDetails";
import Assignments from "./pages/student/Assignments";
import AssignmentDetails from "./pages/student/AssignmentDetails";
import Results from "./pages/student/Results";
import Timetable from "./pages/student/Timetable";
import Fees from "./pages/student/Fees";
import Library from "./pages/student/Library";
import Notices from "./pages/student/Notices";
import AIAssistant from "./pages/student/AIAssistant";
import Settings from "./pages/student/Settings";

// Faculty Pages
import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import FacultyProfile from "./pages/faculty/FacultyProfile";
import FacultyCourses from "./pages/faculty/FacultyCourses";
import FacultyAttendance from "./pages/faculty/FacultyAttendance";
import FacultyMarks from "./pages/faculty/FacultyMarks";
import FacultyAssignments from "./pages/faculty/FacultyAssignments";
import FacultyMaterials from "./pages/faculty/FacultyMaterials";
import FacultyTimetable from "./pages/faculty/FacultyTimetable";
import FacultyNotices from "./pages/faculty/FacultyNotices";
import FacultyAI from "./pages/faculty/FacultyAI";
import FacultySettings from "./pages/faculty/FacultySettings";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminInquiries from "./pages/admin/AdminInquiries";
import Students from "./pages/admin/Students";
import Faculty from "./pages/admin/Faculty";
import AdminDepartments from "./pages/admin/AdminDepartments";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminAttendance from "./pages/admin/AdminAttendance";
import AdminResults from "./pages/admin/AdminResults";
import AdminFees from "./pages/admin/AdminFees";
import AdminLibrary from "./pages/admin/AdminLibrary";
import AdminNotices from "./pages/admin/AdminNotices";
import AdminPlacements from "./pages/admin/AdminPlacements";
import AIAnalytics from "./pages/admin/AIAnalytics";
import AdminSettings from "./pages/admin/AdminSettings";

import NoticeDetails from "./pages/Notice/NoticeDetails";
import NewsDetails from "./pages/News/NewsDetails";
import UpdatesListPage from "./pages/News/UpdatesListPage";
import Gallery from "./pages/Gallery/Gallery";

function App() {
  // Pre-warm backend immediately on initial site visit to reduce Render cold-start wait
  useEffect(() => {
    fetch(`${API_BASE_URL}/health`).catch(() => {});
  }, []);

  return (
    <Routes>
      {/* ================= PUBLIC WEBSITE ================= */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/departments" element={<Departments />} />
        <Route path="/departments/:slug" element={<DepartmentDetails />} />
        <Route path="/admissions" element={<Admissions />} />
        <Route path="/placements" element={<Placements />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/news" element={<UpdatesListPage type="news" />} />
        <Route path="/notices" element={<UpdatesListPage type="notice" />} />
      </Route>
      <Route path="/news/:id" element={<NewsDetails />} />
      <Route path="/notice/:id" element={<NoticeDetails />} />

      {/* ================= LOGIN ================= */}
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* ================= STUDENT PORTAL ================= */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRole="student">
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CourseDetails />} />
        <Route path="assignments" element={<Assignments />} />
        <Route path="assignments/:id" element={<AssignmentDetails />} />
        <Route path="results" element={<Results />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="fees" element={<Fees />} />
        <Route path="library" element={<Library />} />
        <Route path="notices" element={<Notices />} />
        <Route path="ai" element={<AIAssistant />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* ================= FACULTY PORTAL ================= */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRole="faculty">
            <FacultyLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<FacultyDashboard />} />
        <Route path="profile" element={<FacultyProfile />} />
        <Route path="courses" element={<FacultyCourses />} />
        <Route path="attendance" element={<FacultyAttendance />} />
        <Route path="marks" element={<FacultyMarks />} />
        <Route path="assignments" element={<FacultyAssignments />} />
        <Route path="materials" element={<FacultyMaterials />} />
        <Route path="timetable" element={<FacultyTimetable />} />
        <Route path="notices" element={<FacultyNotices />} />
        <Route path="ai" element={<FacultyAI />} />
        <Route path="settings" element={<FacultySettings />} />
      </Route>

      {/* ================= ADMIN PORTAL ================= */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="inquiries" element={<AdminInquiries />} />
        <Route path="students" element={<Students />} />
        <Route path="faculty" element={<Faculty />} />
        <Route path="departments" element={<AdminDepartments />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="attendance" element={<AdminAttendance />} />
        <Route path="results" element={<AdminResults />} />
        <Route path="fees" element={<AdminFees />} />
        <Route path="library" element={<AdminLibrary />} />
        <Route path="notices" element={<AdminNotices />} />
        <Route path="placements" element={<AdminPlacements />} />
        <Route path="ai" element={<AIAnalytics />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* ================= 404 ================= */}
      <Route path="*" element={<h1>404 - Page Not Found</h1>} />
    </Routes>
  );
}

export default App;
