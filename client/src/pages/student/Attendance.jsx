import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  TrendingUp,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Attendance.css";

function Attendance() {
  const navigate = useNavigate();
  const [attendanceInfo, setAttendanceInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAttendance = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/attendance`, {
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
      if (!res.ok || !data?.success || !data?.attendance) {
        throw new Error(data?.message || "Failed to load attendance records.");
      }

      setAttendanceInfo(data.attendance);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setAttendanceInfo(null);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  if (loading) {
    return (
      <div className="satt-page">
        <div className="satt-state" role="status" aria-live="polite">
          <div className="satt-spinner" aria-hidden="true" />
          <h2>Loading attendance records</h2>
          <p>Fetching your subject-wise lecture attendance...</p>
        </div>
      </div>
    );
  }

  if (error || !attendanceInfo) {
    return (
      <div className="satt-page">
        <div className="satt-state satt-state--error" role="alert">
          <AlertCircle size={32} className="satt-state-icon--error" />
          <h2>Could not load attendance</h2>
          <p>{error || "Attendance data is unavailable."}</p>
          <button
            type="button"
            className="satt-btn"
            onClick={fetchAttendance}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const subjects = Array.isArray(attendanceInfo.subjects)
    ? attendanceInfo.subjects
    : [];

  // Calculate overall attendance, warnings, and insight text from subject records (75% minimum)
  const overallTotal = subjects.reduce(
    (sum, s) => sum + (Number(s.total) || 0),
    0
  );
  const overallAttended = subjects.reduce(
    (sum, s) => sum + (Number(s.attended) || 0),
    0
  );
  const overallPercentage =
    overallTotal > 0 ? Math.round((overallAttended / overallTotal) * 100) : 0;

  const isOverallCompliant = overallPercentage >= 75;
  const belowMinSubjects = subjects.filter((s) => {
    const total = Number(s.total) || 0;
    const attended = Number(s.attended) || 0;
    const pct = total > 0 ? (attended / total) * 100 : 0;
    return total > 0 && pct < 75;
  });

  const insightText = (() => {
    if (subjects.length === 0 || overallTotal === 0) {
      return "No lecture attendance records are available yet to generate an insight.";
    }
    if (belowMinSubjects.length === 0) {
      return `Great consistency: all ${subjects.length} subjects meet the 75% GTU minimum requirement with an overall attendance of ${overallPercentage}%.`;
    }
    const recommendations = belowMinSubjects.map((sub) => {
      const needed = Math.max(
        1,
        Math.ceil(3 * Number(sub.total) - 4 * Number(sub.attended))
      );
      return `${needed} more ${sub.name} lecture${needed === 1 ? "" : "s"}`;
    });
    return `You have ${belowMinSubjects.length} subject${
      belowMinSubjects.length === 1 ? "" : "s"
    } below the 75% minimum. Attend at least ${recommendations.join(
      " and "
    )} without absences to reach 75%.`;
  })();

  return (
    <div className="satt-page">
      <header className="satt-header">
        <div>
          <p className="satt-kicker">ACADEMIC RECORD</p>
          <h1>Attendance</h1>
          <p>
            Track your subject-wise attendance for {attendanceInfo.semester}.
          </p>
        </div>

        <div className="satt-term-badge">
          <CalendarDays size={20} aria-hidden="true" />
          <span>
            {attendanceInfo.semester} · {attendanceInfo.department}
          </span>
        </div>
      </header>

      {subjects.length === 0 ? (
        <div className="satt-state">
          <ClipboardCheck size={32} className="satt-state-icon--muted" />
          <h2>No attendance records found</h2>
          <p>No subject attendance records have been logged for your enrollment yet.</p>
        </div>
      ) : (
        <>
          <section className="satt-summary-grid">
            <article className="satt-main-card">
              <div className="satt-main-icon">
                <ClipboardCheck size={28} aria-hidden="true" />
              </div>

              <div>
                <p>Overall Attendance</p>
                <h2>{overallPercentage}%</h2>
                <span>
                  {overallAttended} attended out of {overallTotal} total lectures
                </span>
              </div>

              <div
                className={`satt-progress-circle ${
                  isOverallCompliant
                    ? "satt-progress-circle--good"
                    : "satt-progress-circle--warn"
                }`}
              >
                <strong>{overallPercentage}%</strong>
              </div>
            </article>

            <article
              className={`satt-info-card ${
                isOverallCompliant
                  ? "satt-info-card--good"
                  : "satt-info-card--danger"
              }`}
            >
              {isOverallCompliant ? (
                <CheckCircle2 size={25} aria-hidden="true" />
              ) : (
                <AlertTriangle size={25} aria-hidden="true" />
              )}
              <div>
                <p>Attendance Status</p>
                <h3>
                  {isOverallCompliant ? "Good Standing" : "Below 75% Minimum"}
                </h3>
                <span>
                  {isOverallCompliant
                    ? "You are above the 75% GTU requirement."
                    : "Increase attendance to meet the 75% GTU threshold."}
                </span>
              </div>
            </article>

            <article
              className={`satt-info-card ${
                belowMinSubjects.length === 0
                  ? "satt-info-card--good"
                  : "satt-info-card--warn"
              }`}
            >
              {belowMinSubjects.length === 0 ? (
                <CheckCircle2 size={25} aria-hidden="true" />
              ) : (
                <AlertTriangle size={25} aria-hidden="true" />
              )}
              <div>
                <p>Attention Needed</p>
                <h3>
                  {belowMinSubjects.length}{" "}
                  {belowMinSubjects.length === 1 ? "Subject" : "Subjects"}
                </h3>
                <span>
                  {belowMinSubjects.length === 0
                    ? "All subjects are safely at or above 75%."
                    : `Monitor ${belowMinSubjects.map((s) => s.name).join(", ")}.`}
                </span>
              </div>
            </article>
          </section>

          <section className="satt-table-card">
            <div className="satt-table-header">
              <div>
                <p className="satt-kicker">SUBJECT-WISE REPORT</p>
                <h2>Attendance Details</h2>
              </div>

              <div className="satt-legend">
                <span className="satt-legend--good">
                  75% and above (GTU Safe)
                </span>
                <span className="satt-legend--warn">
                  Below 75% (Detention Risk)
                </span>
              </div>
            </div>

            <div className="satt-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Total Lectures</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Attendance</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {subjects.map((subject) => {
                    const total = Number(subject.total) || 0;
                    const attended = Number(subject.attended) || 0;
                    const absent = Math.max(0, total - attended);
                    const percentage =
                      total > 0 ? Math.round((attended / total) * 100) : 0;
                    const isGood = percentage >= 75;

                    return (
                      <tr key={subject.code || subject.name}>
                        <td>
                          <strong>{subject.name}</strong>
                          {subject.code && (
                            <span className="satt-subj-code">{subject.code}</span>
                          )}
                        </td>
                        <td>{total}</td>
                        <td className="satt-present-cell">{attended}</td>
                        <td className="satt-absent-cell">{absent}</td>
                        <td>
                          <div className="satt-percentage-cell">
                            <span>{percentage}%</span>
                            <progress
                              className={`satt-progress ${
                                isGood
                                  ? "satt-progress--good"
                                  : "satt-progress--warn"
                              }`}
                              value={percentage}
                              max={100}
                              aria-label={`${subject.name} attendance ${percentage}%`}
                            />
                          </div>
                        </td>
                        <td>
                          <span
                            className={`satt-status ${
                              isGood
                                ? "satt-status--good"
                                : "satt-status--warn"
                            }`}
                          >
                            {isGood ? "Good Standing" : "Below 75%"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="satt-insight-card">
            <TrendingUp size={26} aria-hidden="true" />
            <div>
              <h2>Attendance Insight</h2>
              <p>{insightText}</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Attendance;
