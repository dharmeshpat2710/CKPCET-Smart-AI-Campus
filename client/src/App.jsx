import { Suspense, lazy, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { API_BASE_URL } from "./services/api";

// Eager Core Layouts & Entry Views (fast first paint)
import MainLayout from "./layouts/MainLayout";
import StudentLayout from "./layouts/StudentLayout";
import FacultyLayout from "./layouts/FacultyLayout";
import AdminLayout from "./layouts/AdminLayout";
import Home from "./pages/Home/Home";
import Login from "./pages/auth/Login";
import ProtectedRoute from "./components/ProtectedRoute";

// Lazy-Loaded Public Pages
const About = lazy(() => import("./pages/About/About"));
const Departments = lazy(() => import("./pages/Departments/Departments"));
const DepartmentDetails = lazy(() => import("./pages/Departments/DepartmentDetails"));
const Admissions = lazy(() => import("./pages/Admissions/Admissions"));
const Placements = lazy(() => import("./pages/Placements/Placements"));
const Contact = lazy(() => import("./pages/Contact/Contact"));
const ForgotPassword = lazy(() => import("./components/auth/ForgotPassword"));
const NoticeDetails = lazy(() => import("./pages/Notice/NoticeDetails"));
const NewsDetails = lazy(() => import("./pages/News/NewsDetails"));
const UpdatesListPage = lazy(() => import("./pages/News/UpdatesListPage"));
const Gallery = lazy(() => import("./pages/Gallery/Gallery"));

// Lazy-Loaded Student Pages
const Dashboard = lazy(() => import("./pages/student/Dashboard"));
const Profile = lazy(() => import("./pages/student/Profile"));
const Attendance = lazy(() => import("./pages/student/Attendance"));
const Courses = lazy(() => import("./pages/student/Courses"));
const CourseDetails = lazy(() => import("./pages/student/CourseDetails"));
const Assignments = lazy(() => import("./pages/student/Assignments"));
const AssignmentDetails = lazy(() => import("./pages/student/AssignmentDetails"));
const Results = lazy(() => import("./pages/student/Results"));
const Timetable = lazy(() => import("./pages/student/Timetable"));
const Fees = lazy(() => import("./pages/student/Fees"));
const Library = lazy(() => import("./pages/student/Library"));
const Notices = lazy(() => import("./pages/student/Notices"));
const AIAssistant = lazy(() => import("./pages/student/AIAssistant"));
const Settings = lazy(() => import("./pages/student/Settings"));

// Lazy-Loaded Faculty Pages
const FacultyDashboard = lazy(() => import("./pages/faculty/FacultyDashboard"));
const FacultyProfile = lazy(() => import("./pages/faculty/FacultyProfile"));
const FacultyCourses = lazy(() => import("./pages/faculty/FacultyCourses"));
const FacultyAttendance = lazy(() => import("./pages/faculty/FacultyAttendance"));
const FacultyMarks = lazy(() => import("./pages/faculty/FacultyMarks"));
const FacultyAssignments = lazy(() => import("./pages/faculty/FacultyAssignments"));
const FacultyMaterials = lazy(() => import("./pages/faculty/FacultyMaterials"));
const FacultyTimetable = lazy(() => import("./pages/faculty/FacultyTimetable"));
const FacultyNotices = lazy(() => import("./pages/faculty/FacultyNotices"));
const FacultyAI = lazy(() => import("./pages/faculty/FacultyAI"));
const FacultySettings = lazy(() => import("./pages/faculty/FacultySettings"));

// Lazy-Loaded Admin Pages
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminInquiries = lazy(() => import("./pages/admin/AdminInquiries"));
const Students = lazy(() => import("./pages/admin/Students"));
const Faculty = lazy(() => import("./pages/admin/Faculty"));
const AdminDepartments = lazy(() => import("./pages/admin/AdminDepartments"));
const AdminCourses = lazy(() => import("./pages/admin/AdminCourses"));
const AdminAttendance = lazy(() => import("./pages/admin/AdminAttendance"));
const AdminResults = lazy(() => import("./pages/admin/AdminResults"));
const AdminFees = lazy(() => import("./pages/admin/AdminFees"));
const AdminLibrary = lazy(() => import("./pages/admin/AdminLibrary"));
const AdminNotices = lazy(() => import("./pages/admin/AdminNotices"));
const AdminPlacements = lazy(() => import("./pages/admin/AdminPlacements"));
const AIAnalytics = lazy(() => import("./pages/admin/AIAnalytics"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

function PageFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "48vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        color: "#1e40af",
        fontWeight: 500,
        fontSize: "0.95rem",
      }}
    >
      <span
        className="spinner-border spinner-border-sm text-primary"
        aria-hidden="true"
      />
      <span>Loading section...</span>
    </div>
  );
}

function App() {
  // Pre-warm backend immediately on initial site visit to reduce Render cold-start wait
  useEffect(() => {
    fetch(`${API_BASE_URL}/health`).catch(() => {});
  }, []);

  return (
    <Suspense fallback={<PageFallback />}>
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
    </Suspense>
  );
}

export default App;
