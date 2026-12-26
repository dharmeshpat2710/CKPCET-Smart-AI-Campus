import { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  User,
  Clock,
  FileText,
  Download,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL, API_ORIGIN } from "../../services/api";
import "./CourseDetails.css";

function resolveSyllabusUrl(rawUrl) {
  if (!rawUrl) return "";
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl;
  if (rawUrl.startsWith("/uploads/")) return `${API_ORIGIN}${rawUrl}`;
  return rawUrl;
}

function calcBarPct(obtained, max) {
  const o = Number(obtained) || 0;
  const m = Number(max) || 0;
  if (m <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((o / m) * 100)));
}

function CourseDetails() {
  const { id, courseId } = useParams();
  const targetId = id || courseId;
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");

  const handleDownloadMaterial = async (mat) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }
    setDownloadError("");
    try {
      const urlPath =
        mat.downloadUrl ||
        `/student/courses/${encodeURIComponent(targetId)}/materials/${encodeURIComponent(mat.materialId)}/download`;
      const res = await fetch(`${API_BASE_URL}${urlPath}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to download course material.");
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = mat.fileName || `${mat.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setDownloadError(err.message || "Unable to download course material.");
    }
  };

  const fetchCourse = useCallback(async () => {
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
    setNotFound(false);

    try {
      const res = await fetch(
        `${API_BASE_URL}/student/courses/${encodeURIComponent(targetId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      if (res.status === 404) {
        setNotFound(true);
        setCourse(null);
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.course) {
        throw new Error(data?.message || "Failed to load course details.");
      }

      setCourse(data.course);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [targetId, navigate]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  if (loading) {
    return (
      <div className="scrsd-page">
        <div className="scrsd-state" role="status" aria-live="polite">
          <div className="scrsd-spinner" aria-hidden="true" />
          <h2>Loading course details</h2>
          <p>Retrieving syllabus, faculty info, and internal assessment marks...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="scrsd-page">
        <div className="scrsd-state">
          <BookOpen size={32} className="scrsd-state-icon--muted" />
          <h2>Course Not Found</h2>
          <p>The requested course could not be found in your curriculum.</p>
          <Link to="/student/courses" className="scrsd-btn">
            <ArrowLeft size={16} />
            Back to Courses
          </Link>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="scrsd-page">
        <div className="scrsd-state scrsd-state--error" role="alert">
          <AlertCircle size={32} className="scrsd-state-icon--error" />
          <h2>Could not load course</h2>
          <p>{error || "Course details are unavailable."}</p>
          <div className="scrsd-state-actions">
            <Link to="/student/courses" className="scrsd-btn scrsd-btn--secondary">
              <ArrowLeft size={16} />
              Back to Courses
            </Link>
            <button
              type="button"
              className="scrsd-btn"
              onClick={fetchCourse}
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.max(0, Math.min(100, Number(course.progress) || 0));
  const marks = course.marks || {};
  const cia1 = marks.cia1 || { obtained: 0, max: 20 };
  const cia2 = marks.cia2 || { obtained: 0, max: 20 };
  const practical = marks.practical || { obtained: 0, max: 30 };
  const attMarks = marks.attendanceMarks || { obtained: 0, max: 5 };
  const faculty = course.faculty || {};

  return (
    <div className="scrsd-page">
      <Link to="/student/courses" className="scrsd-back-btn">
        <ArrowLeft size={18} />
        Back to Courses
      </Link>

      <header className="scrsd-header">
        <div>
          <p className="scrsd-kicker">COURSE OVERVIEW</p>
          <span className="scrsd-code-badge">{course.id}</span>
          <h1>{course.title}</h1>
          <p>
            {course.department} · {course.semester}
          </p>
        </div>
      </header>

      <section className="scrsd-hero-card">
        <div className="scrsd-hero-left">
          <div className="scrsd-hero-icon">
            <BookOpen size={40} aria-hidden="true" />
          </div>
          <div>
            <h2>{course.title}</h2>
            <p>{course.description}</p>
          </div>
        </div>

        <div className="scrsd-hero-right">
          <div>
            <User size={18} aria-hidden="true" />
            <span>{faculty.name || "Department Faculty"}</span>
          </div>
          <div>
            <GraduationCap size={18} aria-hidden="true" />
            <span>{course.credits} Credits</span>
          </div>
          <div>
            <Clock size={18} aria-hidden="true" />
            <span>{course.schedule}</span>
          </div>
        </div>
      </section>

      <section className="scrsd-stats-grid">
        <article className="scrsd-stat-card">
          <h3>Attendance</h3>
          <p className="scrsd-stat-val">{course.attendancePercentage}%</p>
          <span>
            {course.present} Present · {course.absent} Absent
          </span>
        </article>

        <article className="scrsd-stat-card">
          <h3>Course Progress</h3>
          <p className="scrsd-stat-val">{progressPct}%</p>
          <span>Syllabus Completed</span>
        </article>

        <article className="scrsd-stat-card">
          <h3>Internal Marks</h3>
          <p className="scrsd-stat-val">{marks.internalSummary || "0 / 40"}</p>
          <span>CIA-1 + CIA-2</span>
        </article>

        <article className="scrsd-stat-card">
          <h3>Assignments</h3>
          <p className="scrsd-stat-val">{course.assignmentsCount ?? 0}</p>
          <span>{course.pendingAssignmentsCount ?? 0} Pending</span>
        </article>
      </section>

      <section className="scrsd-section">
        <h2 className="scrsd-section-title">Course Description</h2>
        <div className="scrsd-content-card">
          <p>{course.description}</p>
        </div>
      </section>

      <section className="scrsd-section">
        <h2 className="scrsd-section-title">Course Faculty</h2>
        <div className="scrsd-faculty-card">
          <div className="scrsd-faculty-avatar" aria-hidden="true">
            <User size={44} />
          </div>

          <div className="scrsd-faculty-info">
            <h3>{faculty.name || "Department Faculty"}</h3>
            <p className="scrsd-faculty-designation">
              {faculty.designation || "Assistant Professor"}, {course.department}
            </p>

            <div className="scrsd-faculty-grid">
              <div>
                <span>Qualification</span>
                <strong>{faculty.qualification || "M.Tech / Ph.D."}</strong>
              </div>
              <div>
                <span>Experience</span>
                <strong>{faculty.experience || "5+ Years"}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{faculty.email || "faculty@ckpcet.ac.in"}</strong>
              </div>
              <div>
                <span>Cabin / Room</span>
                <strong>{faculty.cabin || course.room}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="scrsd-section">
        <h2 className="scrsd-section-title">Course Syllabus</h2>
        <div className="scrsd-syllabus-card">
          <div className="scrsd-syllabus-left">
            <div className="scrsd-pdf-icon" aria-hidden="true">
              <FileText size={28} />
            </div>
            <div>
              <h3>Official GTU Course Syllabus ({course.id})</h3>
              <p>
                {course.hasSyllabus
                  ? `Download the GTU syllabus PDF for ${course.title} (${course.id}).`
                  : `Syllabus PDF is not uploaded yet for ${course.title} (${course.id}).`}
              </p>
            </div>
          </div>

          {course.hasSyllabus && course.syllabusUrl && (
            <a
              href={resolveSyllabusUrl(course.syllabusUrl)}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="scrsd-btn"
            >
              <Download size={17} aria-hidden="true" />
              Download Syllabus PDF
            </a>
          )}
        </div>
      </section>

      <section className="scrsd-section">
        <h2 className="scrsd-section-title">Course Notes &amp; Study Materials</h2>
        {downloadError && (
          <div className="scrsd-material-error" role="alert">
            {downloadError}
          </div>
        )}
        {Array.isArray(course.materials) && course.materials.length > 0 ? (
          <div className="scrsd-materials-list">
            {course.materials.map((mat) => (
              <div className="scrsd-syllabus-card" key={mat.materialId || mat.id}>
                <div className="scrsd-syllabus-left">
                  <div className="scrsd-pdf-icon" aria-hidden="true">
                    <FileText size={26} />
                  </div>
                  <div>
                    <h3>{mat.title}</h3>
                    <p>
                      {mat.type} · {mat.format} ({mat.size})
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="scrsd-btn"
                  onClick={() => handleDownloadMaterial(mat)}
                >
                  <Download size={17} aria-hidden="true" />
                  Download
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="scrsd-content-card">
            <p>No lecture notes uploaded for this course yet.</p>
          </div>
        )}
      </section>

      <section className="scrsd-section">
        <h2 className="scrsd-section-title">Internal Assessment</h2>
        <div className="scrsd-marks-card">
          <div className="scrsd-marks-row">
            <span>CIA - 1</span>
            <strong>
              {cia1.obtained} / {cia1.max}
            </strong>
            <progress
              className="scrsd-progress"
              value={calcBarPct(cia1.obtained, cia1.max)}
              max={100}
              aria-label={`CIA 1 score ${cia1.obtained} of ${cia1.max}`}
            />
          </div>

          <div className="scrsd-marks-row">
            <span>CIA - 2</span>
            <strong>
              {cia2.obtained} / {cia2.max}
            </strong>
            <progress
              className="scrsd-progress"
              value={calcBarPct(cia2.obtained, cia2.max)}
              max={100}
              aria-label={`CIA 2 score ${cia2.obtained} of ${cia2.max}`}
            />
          </div>

          <div className="scrsd-marks-row">
            <span>Practical</span>
            <strong>
              {practical.obtained} / {practical.max}
            </strong>
            <progress
              className="scrsd-progress"
              value={calcBarPct(practical.obtained, practical.max)}
              max={100}
              aria-label={`Practical score ${practical.obtained} of ${practical.max}`}
            />
          </div>

          <div className="scrsd-marks-row">
            <span>Attendance Marks</span>
            <strong>
              {attMarks.obtained} / {attMarks.max}
            </strong>
            <progress
              className="scrsd-progress"
              value={calcBarPct(attMarks.obtained, attMarks.max)}
              max={100}
              aria-label={`Attendance marks ${attMarks.obtained} of ${attMarks.max}`}
            />
          </div>

          <div className="scrsd-marks-total">
            <div>
              <h3>Total Internal Marks</h3>
              <p>{marks.totalSummary || "0 / 75"}</p>
            </div>
            <div>
              <h3>Grade</h3>
              <p>{marks.grade || "-"}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CourseDetails;
