import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./FacultyDashboard.css";

function FacultyDashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("faculty_profile");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "faculty") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.dashboard) {
        throw new Error(data?.message || "Failed to load faculty dashboard.");
      }

      setDashboard(data.dashboard);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="fd-page">
        <div className="fd-state" role="status" aria-live="polite">
          <div className="fd-spinner" aria-hidden="true" />
          <h2>Loading Faculty Dashboard</h2>
          <p>Retrieving your assigned courses, lecture schedule, and circulars...</p>
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="fd-page">
        <div className="fd-state fd-state--error" role="alert">
          <AlertCircle size={32} className="fd-state-icon--error" />
          <h2>Could not load dashboard</h2>
          <p>{error || "Faculty dashboard data is unavailable."}</p>
          <button type="button" className="fd-btn fd-btn--primary" onClick={fetchDashboard}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const profile = dashboard.profile || {};
  const rawStats = dashboard.stats || {};
  const lectures = Array.isArray(dashboard.upcomingLectures) ? dashboard.upcomingLectures : [];
  const notices = Array.isArray(dashboard.notices) ? dashboard.notices : [];

  const statsCards = [
    {
      title: "Assigned Courses",
      value: rawStats.assignedCourses ?? 0,
      icon: <BookOpen size={24} aria-hidden="true" />,
      tone: "blue",
    },
    {
      title: "Students Enrolled",
      value: rawStats.studentsEnrolled ?? 0,
      icon: <Users size={24} aria-hidden="true" />,
      tone: "green",
    },
    {
      title: "Today's Attendance",
      value: `${rawStats.todayAttendancePercentage ?? 0}%`,
      icon: <ClipboardCheck size={24} aria-hidden="true" />,
      tone: "orange",
    },
    {
      title: "Pending Submissions",
      value: rawStats.pendingSubmissions ?? 0,
      icon: <GraduationCap size={24} aria-hidden="true" />,
      tone: "purple",
    },
  ];

  const subtitleParts = [profile.designation, profile.department].filter(Boolean);

  return (
    <div className="fd-page">
      <header className="fd-header">
        <div>
          <p className="fd-kicker">FACULTY PORTAL</p>
          <h1>Welcome, {profile.name || "Faculty"}</h1>
          <p className="fd-subtitle">
            {subtitleParts.length > 0
              ? `${subtitleParts.join(" · ")} (CKPCET)`
              : "C. K. Pithawala College of Engineering & Technology"}
          </p>
        </div>

        <div className="fd-header-actions">
          <Link to="/faculty/attendance" className="fd-btn fd-btn--primary">
            <ClipboardCheck size={16} aria-hidden="true" />
            <span>Mark Attendance</span>
          </Link>
          <Link to="/faculty/ai" className="fd-btn fd-btn--secondary">
            <Sparkles size={16} aria-hidden="true" />
            <span>AI Teaching Tools</span>
          </Link>
        </div>
      </header>

      <section className="fd-stats-grid" aria-label="Faculty overview statistics">
        {statsCards.map((item) => (
          <article className={`fd-stat-card fd-stat-card--${item.tone}`} key={item.title}>
            <div className="fd-stat-icon">{item.icon}</div>
            <div>
              <h2>{item.value}</h2>
              <p>{item.title}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="fd-main-grid">
        <section className="fd-card">
          <div className="fd-card-head">
            <h2>
              <CalendarDays size={20} aria-hidden="true" />
              <span>Today&apos;s Teaching Schedule</span>
            </h2>
            <Link to="/faculty/timetable" className="fd-link">
              Full Schedule <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {lectures.length === 0 ? (
            <div className="fd-empty">
              No lectures scheduled for today.
            </div>
          ) : (
            <div className="fd-lecture-list">
              {lectures.map((lecture, index) => (
                <div className="fd-lecture-item" key={`${lecture.subject}-${lecture.time}-${index}`}>
                  <div>
                    <h3>{lecture.subject}</h3>
                    <p>{lecture.room || "Room TBA"}</p>
                  </div>
                  <span className="fd-lecture-time lecture-time">
                    <Clock3 size={14} aria-hidden="true" />
                    <span>{lecture.time}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="fd-card">
          <div className="fd-card-head">
            <h2>
              <Bell size={20} aria-hidden="true" />
              <span>Faculty Circulars</span>
            </h2>
            <Link to="/faculty/notices" className="fd-link">
              All Circulars <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {notices.length === 0 ? (
            <div className="fd-empty">
              No faculty circulars published right now.
            </div>
          ) : (
            <div className="fd-notice-list">
              {notices.map((notice) => (
                <div className="fd-notice-item" key={notice.id || notice.title}>
                  <strong>{notice.title}</strong>
                  {(notice.date || notice.category) && (
                    <span>
                      {[notice.category, notice.date].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="fd-card fd-card--full">
          <div className="fd-card-head">
            <h2>
              <TrendingUp size={20} aria-hidden="true" />
              <span>Teaching Quick Actions</span>
            </h2>
          </div>

          <div className="fd-actions-grid">
            <Link to="/faculty/courses" className="fd-quick-link">
              <span>Manage Assigned Courses &amp; Notes</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/faculty/marks" className="fd-quick-link">
              <span>Enter GTU Internal Marks</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/faculty/assignments" className="fd-quick-link">
              <span>Grade Coursework Submissions</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/faculty/ai" className="fd-quick-link">
              <span>Draft GTU Question Paper</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default FacultyDashboard;
