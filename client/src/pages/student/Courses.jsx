import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Clock,
  User,
  GraduationCap,
  Calendar,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Courses.css";

function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState({ semester: "", department: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCourses = useCallback(async () => {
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
      const res = await fetch(`${API_BASE_URL}/student/courses`, {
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
        throw new Error(data?.message || "Failed to load courses.");
      }

      setCourses(Array.isArray(data.courses) ? data.courses : []);
      setMeta({
        semester: data.semester || "",
        department: data.department || "",
      });
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return (
    <div className="scrs-page">
      <header className="scrs-header">
        <div>
          <p className="scrs-kicker">ENROLLED CURRICULUM</p>
          <h1>My Courses</h1>
          <p>
            {meta.semester || meta.department
              ? `${meta.semester} — ${meta.department}`
              : "Semester courses and syllabus progress"}
          </p>
        </div>
      </header>

      {loading ? (
        <div className="scrs-state" role="status" aria-live="polite">
          <div className="scrs-spinner" aria-hidden="true" />
          <h2>Loading courses</h2>
          <p>Fetching your enrolled courses, faculty, and progress...</p>
        </div>
      ) : error ? (
        <div className="scrs-state scrs-state--error" role="alert">
          <AlertCircle size={32} className="scrs-state-icon--error" />
          <h2>Could not load courses</h2>
          <p>{error}</p>
          <button
            type="button"
            className="scrs-btn"
            onClick={fetchCourses}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      ) : courses.length === 0 ? (
        <div className="scrs-state">
          <BookOpen size={32} className="scrs-state-icon--muted" />
          <h2>No courses found</h2>
          <p>No courses are registered for your current semester yet.</p>
        </div>
      ) : (
        <div className="scrs-grid">
          {courses.map((course) => {
            const pct = Math.max(
              0,
              Math.min(100, Number(course.progress) || 0)
            );
            return (
              <article className="scrs-card" key={course.id}>
                <div className="scrs-top">
                  <BookOpen size={28} aria-hidden="true" />
                  <span className="scrs-code-badge">{course.id}</span>
                </div>

                <h2>{course.title}</h2>

                <div className="scrs-info">
                  <div>
                    <User size={17} aria-hidden="true" />
                    <span>{course.faculty?.name || "Department Faculty"}</span>
                  </div>

                  <div>
                    <GraduationCap size={17} aria-hidden="true" />
                    <span>{course.credits} Credits</span>
                  </div>

                  <div>
                    <Calendar size={17} aria-hidden="true" />
                    <span>{course.schedule}</span>
                  </div>
                </div>

                <div className="scrs-progress-section">
                  <div className="scrs-progress-text">
                    <span>Course Progress</span>
                    <span>{pct}%</span>
                  </div>
                  <progress
                    className="scrs-progress"
                    value={pct}
                    max={100}
                    aria-label={`${course.title} progress ${pct}%`}
                  />
                </div>

                <Link
                  to={`/student/courses/${course.id}`}
                  className="scrs-btn"
                >
                  <Clock size={17} aria-hidden="true" />
                  View Details
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Courses;
