import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ClipboardList,
  CalendarDays,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Award,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Assignments.css";

function Assignments() {
  const navigate = useNavigate();
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAssignments = useCallback(async () => {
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
      const res = await fetch(`${API_BASE_URL}/student/assignments`, {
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
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load assignments.");
      }

      setAssignmentsList(Array.isArray(data.assignments) ? data.assignments : []);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setAssignmentsList([]);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  return (
    <div className="sasg-page">
      <header className="sasg-header">
        <div>
          <p className="sasg-kicker">COURSEWORK &amp; SUBMISSIONS</p>
          <h1>Assignments</h1>
          <p>
            Track all your semester assignments, deadlines, and faculty
            evaluations in one place.
          </p>
        </div>
      </header>

      {loading ? (
        <div className="sasg-state" role="status" aria-live="polite">
          <div className="sasg-spinner" aria-hidden="true" />
          <h2>Loading assignments</h2>
          <p>Fetching your coursework and submission records...</p>
        </div>
      ) : error ? (
        <div className="sasg-state sasg-state--error" role="alert">
          <AlertCircle size={32} className="sasg-state-icon--error" />
          <h2>Could not load assignments</h2>
          <p>{error}</p>
          <button
            type="button"
            className="sasg-btn"
            onClick={fetchAssignments}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      ) : assignmentsList.length === 0 ? (
        <div className="sasg-state">
          <ClipboardList size={32} className="sasg-state-icon--muted" />
          <h2>No assignments found</h2>
          <p>No assignments have been published for your account yet.</p>
        </div>
      ) : (
        <div className="sasg-grid">
          {assignmentsList.map((assignment) => {
            const marksText = String(assignment.marks || assignment.maxMarks || "30");
            const formattedMarks =
              marksText.includes("pts") || marksText.includes("Marks")
                ? marksText
                : `${marksText} pts`;

            return (
              <article className="sasg-card" key={assignment.id}>
                <div className="sasg-top">
                  <ClipboardList size={28} aria-hidden="true" />
                  <span className="sasg-badge" title={assignment.course}>
                    {assignment.courseCode || assignment.course}
                  </span>
                </div>

                <h2>{assignment.title}</h2>

                <div className="sasg-info">
                  <div>
                    <CalendarDays size={18} aria-hidden="true" />
                    <span>
                      <strong>Deadline:</strong> {assignment.dueDate}
                    </span>
                  </div>

                  <div>
                    <Clock3 size={18} aria-hidden="true" />
                    <span>
                      <strong>Marks:</strong> {formattedMarks}
                    </span>
                  </div>
                </div>

                <div className="sasg-status">
                  {assignment.status === "Submitted" && (
                    <span className="sasg-pill sasg-pill--submitted">
                      <CheckCircle2 size={16} />
                      Submitted
                    </span>
                  )}

                  {assignment.status === "Pending" && (
                    <span
                      className={`sasg-pill ${
                        assignment.isPastDue
                          ? "sasg-pill--overdue"
                          : "sasg-pill--pending"
                      }`}
                    >
                      <AlertTriangle size={16} />
                      {assignment.isPastDue ? "Deadline Passed" : "Pending"}
                    </span>
                  )}

                  {assignment.status === "In Progress" && (
                    <span className="sasg-pill sasg-pill--progress">
                      <Clock3 size={16} />
                      In Progress
                    </span>
                  )}

                  {(assignment.status === "Evaluated" ||
                    assignment.status === "Graded") && (
                    <span className="sasg-pill sasg-pill--submitted">
                      <Award size={16} />
                      {assignment.submission?.grade &&
                      assignment.submission.grade !== "Pending"
                        ? `Graded: ${assignment.submission.grade}`
                        : "Graded"}
                    </span>
                  )}
                </div>

                <Link
                  to={`/student/assignments/${assignment.id}`}
                  className="sasg-btn"
                >
                  View Assignment
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Assignments;
