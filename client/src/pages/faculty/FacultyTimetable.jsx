import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  Clock,
  MapPin,
  Download,
  Users,
  BookOpen,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./FacultyTimetable.css";

const DAYS_OF_WEEK = [
  "All Days",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function getLocalWeekdayName(date = new Date()) {
  const names = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return names[date.getDay()] || "Monday";
}

function getDefaultDayTab(date = new Date()) {
  const today = getLocalWeekdayName(date);
  return DAYS_OF_WEEK.includes(today) ? today : "All Days";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function FacultyTimetable() {
  const navigate = useNavigate();

  const [schedule, setSchedule] = useState([]);
  const [facultyInfo, setFacultyInfo] = useState({
    facultyId: "",
    name: "",
    designation: "",
    department: "",
  });
  const [selectedDay, setSelectedDay] = useState(() => getDefaultDayTab());
  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });
  const [todayWeekday, setTodayWeekday] = useState(() => getLocalWeekdayName());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
      setTodayWeekday(getLocalWeekdayName(now));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchTimetable = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    const role = localStorage.getItem("userRole");
    if (!token || (role && role !== "faculty")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/faculty/timetable`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to load faculty timetable.");
      }

      setSchedule(Array.isArray(data.schedule) ? data.schedule : []);
      if (data.faculty) {
        setFacultyInfo({
          facultyId: data.faculty.facultyId || "",
          name: data.faculty.name || "",
          designation: data.faculty.designation || "",
          department: data.faculty.department || "",
        });
      }
    } catch (err) {
      setError(err.message || "Failed to load timetable from server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const isCurrentClass = (slot) => {
    if (!slot || slot.day !== todayWeekday) return false;
    const start = Number(slot.startMinutes);
    const end = Number(slot.endMinutes);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
    return nowMinutes >= start && nowMinutes < end;
  };

  const filteredSchedule = schedule.filter((item) =>
    selectedDay === "All Days" ? true : item.day === selectedDay
  );

  const todayCount = schedule.filter((item) => item.day === todayWeekday).length;
  const theoryCount = schedule.filter((item) =>
    String(item.type || "").toLowerCase().includes("theory")
  ).length;
  const labCount = schedule.filter((item) =>
    String(item.type || "").toLowerCase().includes("lab")
  ).length;

  const handleDownloadReport = () => {
    const generatedAt = new Date().toLocaleString("en-IN");
    const rowsHtml = filteredSchedule
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(item.day)}</td>
            <td>${escapeHtml(item.time)}</td>
            <td>${escapeHtml(item.subject)}${item.code ? ` (${escapeHtml(item.code)})` : ""}</td>
            <td>${escapeHtml(item.type || "Theory Lecture")}</td>
            <td>${escapeHtml(item.batch || item.semester || "—")}</td>
            <td>${escapeHtml(item.room || "—")}</td>
          </tr>
        `
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Faculty Timetable Report — ${escapeHtml(facultyInfo.name || "CKPCET")}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 32px; }
    h1 { color: #0b3c7a; margin-bottom: 4px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; font-size: 13px; }
    th { background: #0b3c7a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>CKPCET Faculty Timetable Report</h1>
  <div class="meta">
    Faculty: <strong>${escapeHtml(facultyInfo.name || "Faculty Member")}</strong>
    ${facultyInfo.facultyId ? ` (${escapeHtml(facultyInfo.facultyId)})` : ""}
    ${facultyInfo.department ? ` · ${escapeHtml(facultyInfo.department)}` : ""}
    <br />
    Filter: ${escapeHtml(selectedDay)} · Generated: ${escapeHtml(generatedAt)}
  </div>
  <table>
    <thead>
      <tr>
        <th>Day</th>
        <th>Time Slot</th>
        <th>Course / Subject</th>
        <th>Type</th>
        <th>Batch / Semester</th>
        <th>Room / Lab</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="6">No timetable slots found for this selection.</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `CKPCET_Faculty_Timetable_${(facultyInfo.facultyId || "report").replace(/[^a-zA-Z0-9_-]/g, "")}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="ftt-page">
        <div className="ftt-state" role="status">
          <div className="ftt-spinner" aria-hidden="true" />
          <p>Loading your teaching schedule...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ftt-page">
        <div className="ftt-state ftt-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load timetable</h2>
          <p>{error}</p>
          <button
            type="button"
            className="ftt-btn ftt-btn--primary"
            onClick={fetchTimetable}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ftt-page">
      {/* HEADER */}
      <header className="ftt-header">
        <div>
          <p className="ftt-kicker">Weekly Teaching Schedule</p>
          <h1>Faculty Timetable</h1>
          <p className="ftt-subtitle">
            {facultyInfo.name ? `${facultyInfo.name}` : "Assigned Schedule"}
            {facultyInfo.department ? ` · ${facultyInfo.department}` : ""}
            {" · Centrally managed by Administration"}
          </p>
        </div>

        <button
          type="button"
          className="ftt-btn ftt-btn--secondary"
          onClick={handleDownloadReport}
          disabled={filteredSchedule.length === 0}
        >
          <Download size={16} />
          Download Report
        </button>
      </header>

      {/* STATS */}
      <section className="ftt-stats-row" aria-label="Schedule overview">
        <div className="ftt-stat-card">
          <span className="ftt-stat-label">Today ({todayWeekday})</span>
          <strong className="ftt-stat-value">{todayCount}</strong>
        </div>
        <div className="ftt-stat-card">
          <span className="ftt-stat-label">Total Weekly Slots</span>
          <strong className="ftt-stat-value">{schedule.length}</strong>
        </div>
        <div className="ftt-stat-card">
          <span className="ftt-stat-label">Theory / Labs</span>
          <strong className="ftt-stat-value">
            {theoryCount} / {labCount}
          </strong>
        </div>
      </section>

      {/* DAY FILTER */}
      <div className="ftt-days-bar" role="tablist" aria-label="Filter by weekday">
        {DAYS_OF_WEEK.map((day) => {
          const isToday = day === todayWeekday;
          return (
            <button
              key={day}
              type="button"
              className={`ftt-day-btn ${selectedDay === day ? "ftt-day-btn--active" : ""}`}
              onClick={() => setSelectedDay(day)}
            >
              <span>{day}</span>
              {isToday && <span className="ftt-today-dot">Today</span>}
            </button>
          );
        })}
      </div>

      {/* SCHEDULE LIST */}
      {filteredSchedule.length === 0 ? (
        <div className="ftt-state">
          <Calendar size={36} className="ftt-muted-icon" />
          <h2>
            {schedule.length === 0
              ? "No timetable slots assigned yet"
              : `No classes scheduled for ${selectedDay}`}
          </h2>
          <p>
            {schedule.length === 0
              ? "Teaching slots allocated to your faculty profile by the administrator will appear here."
              : 'Select another weekday or "All Days" to view your full weekly schedule.'}
          </p>
        </div>
      ) : (
        <div className="ftt-grid">
          {filteredSchedule.map((slot) => {
            const activeNow = isCurrentClass(slot);
            const isLab = String(slot.type || "").toLowerCase().includes("lab");
            return (
              <article
                className={`ftt-card ${activeNow ? "ftt-card--current" : ""}`}
                key={slot.id}
              >
                <div className="ftt-card-top">
                  <div className="ftt-badges">
                    <span className="ftt-day-badge">{slot.day}</span>
                    {activeNow && (
                      <span className="ftt-live-badge">Current Class</span>
                    )}
                  </div>
                  <span
                    className={`ftt-type-badge ${
                      isLab ? "ftt-type--lab" : "ftt-type--lecture"
                    }`}
                  >
                    {slot.type || "Theory Lecture"}
                  </span>
                </div>

                <h3 className="ftt-subject">{slot.subject}</h3>
                {slot.code && (
                  <p className="ftt-code">Course Code: {slot.code}</p>
                )}

                <div className="ftt-details">
                  <div className="ftt-detail-row">
                    <Clock size={15} aria-hidden="true" />
                    <span>{slot.time}</span>
                  </div>
                  <div className="ftt-detail-row">
                    <MapPin size={15} aria-hidden="true" />
                    <span>Room: {slot.room || "TBA"}</span>
                  </div>
                  <div className="ftt-detail-row">
                    <Users size={15} aria-hidden="true" />
                    <span>Batch: {slot.batch || slot.semester || "General"}</span>
                  </div>
                  {slot.semester && (
                    <div className="ftt-detail-row">
                      <BookOpen size={15} aria-hidden="true" />
                      <span>
                        {slot.semester}
                        {slot.department ? ` · ${slot.department}` : ""}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FacultyTimetable;
