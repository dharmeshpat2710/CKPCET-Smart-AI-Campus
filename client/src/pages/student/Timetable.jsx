import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  MapPin,
  User,
  Download,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadTimetableSheet } from "../../utils/downloadHelper";
import "./Timetable.css";

const DAYS_LIST = [
  "All",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function getInitialDayFilter() {
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(
    new Date()
  );
  if (weekday === "Sunday") return "All";
  return DAYS_LIST.includes(weekday) ? weekday : "All";
}

function Timetable() {
  const navigate = useNavigate();
  const [selectedDay, setSelectedDay] = useState(getInitialDayFilter);
  const [timetableInfo, setTimetableInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchTimetable = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/timetable`, {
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
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load timetable.");
      }

      setTimetableInfo(data);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setTimetableInfo(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  if (loading) {
    return (
      <div className="sp-page stt-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading timetable</h2>
          <p>Retrieving your weekly class and laboratory schedule...</p>
        </div>
      </div>
    );
  }

  if (error || !timetableInfo) {
    return (
      <div className="sp-page stt-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not load timetable</h2>
          <p>{error || "Timetable data is currently unavailable."}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={fetchTimetable}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const todayWeekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const allSchedule = Array.isArray(timetableInfo.schedule)
    ? timetableInfo.schedule
    : [];
  const displayedDays =
    selectedDay === "All"
      ? allSchedule.filter((d) => Array.isArray(d.classes) && d.classes.length > 0)
      : allSchedule.filter(
          (d) => d.day.toLowerCase() === selectedDay.toLowerCase()
        );

  return (
    <div className="sp-page stt-page">
      <header className="sp-header">
        <div>
          <p className="sp-kicker">WEEKLY SCHEDULE</p>
          <h1>Class Timetable</h1>
          <p className="sp-subtitle">
            {timetableInfo.semester} · {timetableInfo.department}
          </p>
        </div>

        <button
          type="button"
          className="sp-btn sp-btn--secondary"
          onClick={() =>
            downloadTimetableSheet({
              day: selectedDay,
              department: timetableInfo.department,
              semester: timetableInfo.semester,
              schedule: displayedDays,
            })
          }
        >
          <Download size={17} />
          Export Timetable
        </button>
      </header>

      <div className="sp-card stt-filter-bar" role="tablist" aria-label="Filter by weekday">
        {DAYS_LIST.map((day) => {
          const isToday = day === todayWeekday;
          const active = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              className={`sp-btn sp-btn--sm ${
                active ? "sp-btn--primary" : "sp-btn--ghost"
              }`}
              onClick={() => setSelectedDay(day)}
            >
              {day}
              {isToday ? " (Today)" : ""}
            </button>
          );
        })}
      </div>

      <section className="sp-card stt-card">
        <div className="stt-card-title">
          <CalendarDays size={24} aria-hidden="true" />
          <h2>Weekly Schedule Grid</h2>
        </div>

        {displayedDays.length === 0 ? (
          <div className="stt-empty">
            No classes scheduled for {selectedDay}.
          </div>
        ) : (
          displayedDays.map((day) => {
            const isTodayDay = day.day === todayWeekday;
            const dayClasses = Array.isArray(day.classes) ? day.classes : [];
            return (
              <div className="stt-day-section" key={day.day}>
                <div className="stt-day-header">
                  <h3>
                    {day.day}
                    {isTodayDay && (
                      <span className="stt-today-pill">Today</span>
                    )}
                  </h3>
                  <span className="stt-count-badge">
                    {dayClasses.length}{" "}
                    {dayClasses.length === 1 ? "Session" : "Sessions"}
                  </span>
                </div>

                {dayClasses.length === 0 ? (
                  <div className="stt-empty">
                    No classes scheduled on {day.day}.
                  </div>
                ) : (
                  <div className="sp-table-wrap">
                    <table className="sp-table">
                      <thead>
                        <tr>
                          <th className="sp-table-th">Time Slot</th>
                          <th className="sp-table-th">Subject</th>
                          <th className="sp-table-th">Faculty In-Charge</th>
                          <th className="sp-table-th">Lecture Hall / Lab</th>
                        </tr>
                      </thead>

                      <tbody>
                        {dayClasses.map((item, index) => {
                          const isCurrent =
                            isTodayDay &&
                            Number.isFinite(Number(item.startMinutes)) &&
                            Number.isFinite(Number(item.endMinutes)) &&
                            nowMinutes >= Number(item.startMinutes) &&
                            nowMinutes < Number(item.endMinutes);

                          return (
                            <tr
                              className={`sp-table-tr${
                                isCurrent ? " stt-row--current" : ""
                              }`}
                              key={item.id || `${day.day}-${index}`}
                            >
                              <td className="sp-table-td stt-time-cell">
                                <span className="stt-inline-icon">
                                  <Clock size={15} aria-hidden="true" />
                                  {item.time}
                                </span>
                              </td>

                              <td className="sp-table-td">
                                <div className="stt-subject-wrap">
                                  <strong>{item.subject}</strong>
                                  {isCurrent && (
                                    <span className="stt-live-badge">
                                      Current Class
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="sp-table-td">
                                <span className="stt-inline-icon">
                                  <User size={15} aria-hidden="true" />
                                  {item.faculty}
                                </span>
                              </td>

                              <td className="sp-table-td">
                                <span className="stt-room-badge">
                                  <MapPin size={14} aria-hidden="true" />
                                  {item.room}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}

export default Timetable;
