import "./FacultyDashboard.css";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Users,
  ClipboardCheck,
  CalendarDays,
  Bell,
  Clock3,
  GraduationCap,
  TrendingUp,
  Sparkles,
  ArrowRight,
  Upload,
  PlusCircle,
} from "lucide-react";

function FacultyDashboard() {
  const stats = [
    {
      title: "Assigned Courses",
      value: "4",
      icon: <BookOpen size={28} />,
      color: "blue",
    },
    {
      title: "Students Enrolled",
      value: "248",
      icon: <Users size={28} />,
      color: "green",
    },
    {
      title: "Today's Attendance",
      value: "92%",
      icon: <ClipboardCheck size={28} />,
      color: "orange",
    },
    {
      title: "Pending Submissions",
      value: "16",
      icon: <GraduationCap size={28} />,
      color: "purple",
    },
  ];

  const lectures = [
    {
      subject: "Advanced DBMS (3150710)",
      time: "09:00 AM - 10:00 AM",
      room: "Lab 402 · Sem 5 IT",
    },
    {
      subject: "Web Application Development",
      time: "11:00 AM - 12:00 PM",
      room: "Room 305 · Sem 5 IT",
    },
    {
      subject: "Mini Project Guidance & Viva",
      time: "02:00 PM - 03:00 PM",
      room: "Seminar Hall · B.E. IT",
    },
  ];

  const notices = [
    "Departmental Academic Board meeting on Friday at 11:00 AM in Conference Hall.",
    "Submit GTU internal continuous assessment marks before 25th July 2026.",
    "NBA Accreditation curriculum compliance documentation review next week.",
  ];

  let facultyName = "Prof. Suhani Chauhan";
  try {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name && storedUser.name !== "Prof. Harsh Jadav" && storedUser.name !== "Harsh Jadav") {
      facultyName = storedUser.name === "Dr. Suhani Chauhan" ? "Prof. Suhani Chauhan" : storedUser.name;
    }
  } catch (e) {}

  return (
    <div className="faculty-dashboard">
      <div className="faculty-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Welcome, {facultyName}</h1>
          <p className="text-secondary">Assistant Professor · Information Technology (CKPCET)</p>
        </div>

        <div className="d-flex gap-2">
          <Link to="/faculty/attendance" className="btn btn-primary rounded-pill px-4">
            <ClipboardCheck size={16} className="me-2 d-inline" /> Mark Attendance
          </Link>
          <Link to="/faculty/ai" className="btn btn-outline-primary rounded-pill px-4">
            <Sparkles size={16} className="me-2 d-inline" /> AI Teaching Tools
          </Link>
        </div>
      </div>

      <div className="faculty-stats">
        {stats.map((item, index) => (
          <div className={`faculty-card ${item.color}`} key={index}>
            <div className="faculty-icon">{item.icon}</div>
            <div>
              <h2>{item.value}</h2>
              <p>{item.title}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="faculty-grid">
        <div className="dashboard-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="m-0">
              <CalendarDays size={22} className="me-2 d-inline text-primary" />
              Today's Teaching Schedule
            </h2>
            <Link to="/faculty/timetable" className="small text-decoration-none">
              Full Schedule <ArrowRight size={14} className="d-inline" />
            </Link>
          </div>

          {lectures.map((lecture, index) => (
            <div className="lecture-item" key={index}>
              <div>
                <h3>{lecture.subject}</h3>
                <p>{lecture.room}</p>
              </div>

              <span>
                <Clock3 size={16} />
                {lecture.time}
              </span>
            </div>
          ))}
        </div>

        <div className="dashboard-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="m-0">
              <Bell size={22} className="me-2 d-inline text-primary" />
              Faculty Circulars
            </h2>
            <Link to="/faculty/notices" className="small text-decoration-none">
              All Circulars <ArrowRight size={14} className="d-inline" />
            </Link>
          </div>

          {notices.map((notice, index) => (
            <div className="notice-item" key={index}>
              • {notice}
            </div>
          ))}
        </div>

        <div className="dashboard-card">
          <h2 className="mb-3">
            <TrendingUp size={22} className="me-2 d-inline text-primary" />
            Teaching Quick Actions
          </h2>

          <div className="d-flex flex-column gap-2">
            <Link to="/faculty/marks" className="btn btn-light border text-start d-flex justify-content-between align-items-center p-2 rounded-3">
              <span>📊 Enter GTU Internal Marks</span>
              <ArrowRight size={15} />
            </Link>

            <Link to="/faculty/assignments" className="btn btn-light border text-start d-flex justify-content-between align-items-center p-2 rounded-3">
              <span>📝 Grade Coursework Submissions</span>
              <ArrowRight size={15} />
            </Link>

            <Link to="/faculty/materials" className="btn btn-light border text-start d-flex justify-content-between align-items-center p-2 rounded-3">
              <span>📤 Upload PPT & Lecture Notes</span>
              <ArrowRight size={15} />
            </Link>

            <Link to="/faculty/ai" className="btn btn-light border text-start d-flex justify-content-between align-items-center p-2 rounded-3">
              <span>🤖 Draft GTU Question Paper</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FacultyDashboard;
