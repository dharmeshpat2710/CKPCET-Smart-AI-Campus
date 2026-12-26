import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Award,
  FileText,
  CreditCard,
  Clock,
  Bell,
  Sparkles,
  ArrowRight,
  CalendarDays,
  AlertCircle,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Dashboard.css";

function getLocalTodayParams() {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(now);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return {
    now,
    weekday,
    todayIso: `${year}-${month}-${day}`,
  };
}

function formatEventDateBadge(eventDate) {
  const [y, m, d] = String(eventDate || "").split("-").map(Number);
  if (!y || !m || !d) return { day: "--", month: "---" };
  const dateObj = new Date(y, m - 1, d);
  return {
    day: String(dateObj.getDate()).padStart(2, "0"),
    month: dateObj.toLocaleDateString("en-IN", { month: "short" }),
  };
}

function calcPercent(completed, total) {
  const numCompleted = Number(completed) || 0;
  const numTotal = Number(total) || 0;
  if (numTotal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((numCompleted / numTotal) * 100)));
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Calculate greeting and formatted date inside the component
  const { now, weekday, todayIso } = getLocalTodayParams();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const formattedDate = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const loadDashboard = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    const rawUser = localStorage.getItem("user");

    let parsedUser = null;
    try {
      parsedUser = rawUser ? JSON.parse(rawUser) : null;
    } catch {
      parsedUser = null;
    }

    if (!token || !parsedUser || parsedUser.role !== "student") {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { weekday: currentWeekday, todayIso: currentTodayIso } =
        getLocalTodayParams();
      const params = new URLSearchParams({
        weekday: currentWeekday,
        today: currentTodayIso,
      });

      const res = await fetch(`${API_BASE_URL}/student/dashboard?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.dashboard) {
        throw new Error(data?.message || "Unable to load student dashboard.");
      }

      setDashboard(data.dashboard);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="student-dashboard">
        <div className="dashboard-state-card" role="status" aria-live="polite">
          <div className="dashboard-spinner" aria-hidden="true" />
          <h2>Loading your dashboard</h2>
          <p>Fetching your academic overview, today&apos;s classes, and notices...</p>
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="student-dashboard">
        <div className="dashboard-state-card dashboard-state-card--error" role="alert">
          <AlertCircle size={32} className="state-error-icon" />
          <h2>Could not load dashboard</h2>
          <p>{error || "Dashboard data is currently unavailable."}</p>
          <button
            type="button"
            className="retry-btn"
            onClick={loadDashboard}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const {
    profile = {},
    stats = {},
    progress = {},
    todayTimetable = {},
    notices = [],
    pendingAssignments = [],
    upcomingEvents = [],
  } = dashboard;

  // Attendance calculation: preserve 0% explicitly
  const rawAttendance = Number(stats.attendancePercentage);
  const attendancePct = Number.isFinite(rawAttendance)
    ? Math.max(0, Math.min(100, rawAttendance))
    : 0;
  const attendanceDisplay = Number.isInteger(attendancePct)
    ? `${attendancePct}%`
    : `${attendancePct.toFixed(1)}%`;

  const attendanceTier =
    attendancePct >= 85
      ? { label: "Good", modifier: "good" }
      : attendancePct >= 75
        ? { label: "Average", modifier: "average" }
        : { label: "Low", modifier: "low" };

  const cpiNum = Number(stats.currentCpi);
  const cpiDisplay = Number.isFinite(cpiNum) ? cpiNum.toFixed(2) : "0.00";

  const pendingCount = Number.isFinite(Number(stats.pendingAssignmentsCount))
    ? Number(stats.pendingAssignmentsCount)
    : pendingAssignments.length;

  const feeStatusLabel = stats.feeStatus || "Pending";
  const isFeePaid = feeStatusLabel.toLowerCase() === "paid";

  // Progress bars (Credits Completed and Assignments Submitted only)
  const creditsCompleted = Number(progress.creditsCompleted) || 0;
  const totalCredits = Number(progress.totalCredits) || 0;
  const creditsPercent = calcPercent(creditsCompleted, totalCredits);

  const assignmentsSubmitted = Number(progress.assignmentsSubmitted) || 0;
  const assignmentsTotal = Number(progress.assignmentsTotal) || 0;
  const assignmentsPercent = calcPercent(assignmentsSubmitted, assignmentsTotal);

  // Today's classes & current/next highlight
  const todayClasses = Array.isArray(todayTimetable.classes)
    ? todayTimetable.classes
    : [];
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const currentClassIdx = todayClasses.findIndex(
    (cls) => nowMinutes >= cls.startMinutes && nowMinutes < cls.endMinutes
  );
  const nextClassIdx =
    currentClassIdx === -1
      ? todayClasses.findIndex((cls) => cls.startMinutes > nowMinutes)
      : -1;

  // Upcoming events filtered to >= today and sorted ascending by date
  const filteredEvents = (Array.isArray(upcomingEvents) ? upcomingEvents : [])
    .filter((ev) => ev.eventDate && ev.eventDate >= todayIso)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  return (
    <div className="student-dashboard">
      {/* 1. Welcome Header */}
      <div className="student-welcome">
        <div className="welcome-text">
          <h1>
            {greeting}, {profile.name || "Student"}
          </h1>
          <p>
            {profile.department || "Engineering"} •{" "}
            {profile.semesterLabel || `Semester ${profile.semester || "-"}`} •
            Enrollment: <span>{profile.enrollment || "-"}</span>
          </p>
        </div>
        <div className="welcome-date">{formattedDate}</div>
      </div>

      {/* 2. Stat Cards */}
      <div className="student-stats-grid">
        {/* Attendance */}
        <div className="student-stat-card">
          <div className="stat-header">
            <div className="stat-icon blue">
              <CalendarCheck size={20} />
            </div>
            <span className={`stat-badge att-${attendanceTier.modifier}`}>
              {attendanceTier.label}
            </span>
          </div>
          <div className={`stat-value att-value-${attendanceTier.modifier}`}>
            {attendanceDisplay}
          </div>
          <div className="stat-title">Attendance</div>
          <div className="attendance-progress">
            <progress
              className={`dash-progress dash-progress--${attendanceTier.modifier}`}
              value={attendancePct}
              max={100}
              aria-label={`Attendance ${attendanceDisplay}, ${attendanceTier.label}`}
            />
          </div>
        </div>

        {/* Current CPI */}
        <div className="student-stat-card">
          <div className="stat-header">
            <div className="stat-icon cyan">
              <Award size={20} />
            </div>
            <span className="stat-badge neutral">CGPA Scale</span>
          </div>
          <div className="stat-value">{cpiDisplay}</div>
          <div className="stat-title">Current CPI</div>
          <div className="stat-sub">Out of 10.00 GTU scale</div>
        </div>

        {/* Pending Assignments (replaces Current Semester) */}
        <div className="student-stat-card">
          <div className="stat-header">
            <div className="stat-icon indigo">
              <FileText size={20} />
            </div>
            <span className={`stat-badge ${pendingCount === 0 ? "paid" : "pending"}`}>
              {pendingCount === 0 ? "All Clear" : "Action Needed"}
            </span>
          </div>
          <div className="stat-value">{pendingCount}</div>
          <div className="stat-title">Pending Assignments</div>
          <div className="stat-sub">
            {pendingCount === 0
              ? "No pending submissions"
              : `${pendingCount} awaiting submission`}
          </div>
        </div>

        {/* Fee Status */}
        <div className="student-stat-card">
          <div className="stat-header">
            <div className="stat-icon green">
              <CreditCard size={20} />
            </div>
            <span className={`stat-badge ${isFeePaid ? "paid" : "unpaid"}`}>
              {isFeePaid ? "Verified" : "Due"}
            </span>
          </div>
          <div className={`stat-value ${isFeePaid ? "fee-paid-text" : "fee-due-text"}`}>
            {feeStatusLabel}
          </div>
          <div className="stat-title">Fee Status</div>
          <div className="stat-sub">
            {profile.semesterLabel || "Current Semester"} Tuition
          </div>
        </div>
      </div>

      {/* 3. Timetable and Notices */}
      <div className="student-dashboard-grid">
        {/* Today's Timetable */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <h3>
              <Clock size={18} /> Today&apos;s Timetable ({todayTimetable.weekday || weekday})
            </h3>
            <button
              type="button"
              className="view-link"
              onClick={() => navigate("/student/timetable")}
            >
              Full Schedule
            </button>
          </div>
          <div className="panel-body">
            {todayClasses.length === 0 ? (
              <div className="panel-empty-state">No classes today</div>
            ) : (
              <div className="timetable-list">
                {todayClasses.map((cls, idx) => {
                  const isCurrent = idx === currentClassIdx;
                  const isNext = currentClassIdx === -1 && idx === nextClassIdx;
                  return (
                    <div
                      key={cls.id || `${cls.timeSlot}-${cls.subject}-${idx}`}
                      className={`timetable-row${
                        isCurrent
                          ? " timetable-row--current"
                          : isNext
                            ? " timetable-row--next"
                            : ""
                      }`}
                    >
                      <div className="tt-time">{cls.timeSlot}</div>
                      <div className="tt-info">
                        <div className="tt-subject-row">
                          <span className="tt-subject">{cls.subject}</span>
                          {isCurrent && (
                            <span className="tt-status-badge tt-status-badge--current">
                              Current
                            </span>
                          )}
                          {isNext && (
                            <span className="tt-status-badge tt-status-badge--next">
                              Next
                            </span>
                          )}
                        </div>
                        <div className="tt-meta">
                          {cls.faculty} • {cls.room}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Latest Notices */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <h3>
              <Bell size={18} /> Latest Notices
            </h3>
            <button
              type="button"
              className="view-link"
              onClick={() => navigate("/student/notices")}
            >
              View All
            </button>
          </div>
          <div className="panel-body">
            {notices.length === 0 ? (
              <div className="panel-empty-state">No notices available</div>
            ) : (
              <div className="notices-list">
                {notices.map((n, idx) => (
                  <div key={n.id || idx} className="notice-row">
                    <div className="notice-row-content">
                      <span className="notice-cat">{n.category || "Notice"}</span>
                      <h4>{n.title}</h4>
                      <span className="notice-date">{n.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Assignments and AI Card */}
      <div className="student-dashboard-grid">
        {/* Assignments Due */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <h3>
              <FileText size={18} /> Assignments Due
            </h3>
            <button
              type="button"
              className="view-link"
              onClick={() => navigate("/student/assignments")}
            >
              Manage All
            </button>
          </div>
          <div className="panel-body">
            {pendingAssignments.length === 0 ? (
              <div className="panel-empty-state">No pending assignments</div>
            ) : (
              <div className="assignments-list">
                {pendingAssignments.map((a, idx) => (
                  <div key={a.id || idx} className="assignment-row">
                    <div className="asg-left">
                      <span className="asg-sub">{a.subject}</span>
                      <h4>{a.title}</h4>
                    </div>
                    <div className="asg-right">
                      <span className="asg-due">Due: {a.dueDate}</span>
                      <span className="asg-badge">{a.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Assistant Quick Card */}
        <div className="dashboard-panel ai-promo-panel">
          <div className="ai-promo-content">
            <div className="ai-promo-icon">
              <Sparkles size={24} />
            </div>
            <h3>AI Campus Assistant</h3>
            <p>
              Need help with your studies, GTU exam notes, assignment deadlines,
              or timetable questions?
            </p>
            <button
              type="button"
              className="ai-launch-btn"
              onClick={() => navigate("/student/ai")}
            >
              Open AI Assistant <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 5. Progress and Events */}
      <div className="student-progress-section">
        {/* Academic Progress: Credits Completed & Assignments Submitted */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <h3>
              <BookOpen size={18} /> Academic Progress
            </h3>
          </div>
          <div className="progress-bars-stack">
            <div className="progress-item">
              <div className="progress-label">
                <span>Credits Completed</span>
                <span className="progress-val">
                  {creditsCompleted}/{totalCredits} ({creditsPercent}%)
                </span>
              </div>
              <progress
                className="dash-progress dash-progress--primary"
                value={creditsPercent}
                max={100}
                aria-label={`Credits Completed ${creditsCompleted} of ${totalCredits}`}
              />
            </div>

            <div className="progress-item">
              <div className="progress-label">
                <span>Assignments Submitted</span>
                <span className="progress-val">
                  {assignmentsSubmitted}/{assignmentsTotal} ({assignmentsPercent}%)
                </span>
              </div>
              <progress
                className="dash-progress dash-progress--green"
                value={assignmentsPercent}
                max={100}
                aria-label={`Assignments Submitted ${assignmentsSubmitted} of ${assignmentsTotal}`}
              />
            </div>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <h3>
              <CalendarDays size={18} /> Upcoming Events
            </h3>
          </div>
          <div className="events-mini-list">
            {filteredEvents.length === 0 ? (
              <div className="panel-empty-state">No upcoming events</div>
            ) : (
              filteredEvents.map((ev) => {
                const badge = formatEventDateBadge(ev.eventDate);
                return (
                  <div key={ev.id || `${ev.title}-${ev.eventDate}`} className="event-row">
                    <div
                      className="event-date-box"
                      style={{
                        borderColor: ev.color || "#2563eb",
                        color: ev.color || "#2563eb",
                      }}
                    >
                      <span className="ev-day">{badge.day}</span>
                      <span className="ev-month">{badge.month}</span>
                    </div>
                    <div className="event-details">
                      <span className="event-title">{ev.title}</span>
                      {ev.venue && <span className="event-venue">{ev.venue}</span>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
