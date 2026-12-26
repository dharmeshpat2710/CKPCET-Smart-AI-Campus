import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Users,
  CalendarDays,
  Clock3,
  Upload,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Edit,
  FileText,
  Download,
  Trash2,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./FacultyCourses.css";

const ALLOWED_EXTENSIONS = [".pdf", ".ppt", ".pptx", ".docx", ".xlsx", ".zip"];
const MAX_MATERIAL_BYTES = 20 * 1024 * 1024; // 20 MB

function getFileExtension(name) {
  const idx = String(name || "").lastIndexOf(".");
  return idx >= 0 ? String(name).slice(idx).toLowerCase() : "";
}

function FacultyCourses() {
  const navigate = useNavigate();
  const [coursesList, setCoursesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Edit course modal
  const [editingCourse, setEditingCourse] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Upload material modal
  const [uploadMaterialCourse, setUploadMaterialCourse] = useState(null);
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialType, setMaterialType] = useState("Lecture Notes / PPT Slides");
  const [materialFile, setMaterialFile] = useState(null);
  const [materialUploading, setMaterialUploading] = useState(false);
  const [materialError, setMaterialError] = useState("");
  const [courseMaterials, setCourseMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);

  // Students modal
  const [viewStudentsCourse, setViewStudentsCourse] = useState(null);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const activeStudentsRequestRef = useRef(0);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("faculty_profile");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchCourses = useCallback(async () => {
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
    setPageError("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/courses`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !Array.isArray(data.courses)) {
        throw new Error(data?.message || "Failed to load assigned courses.");
      }

      setCoursesList(data.courses);
    } catch (err) {
      setPageError(err.message || "Unable to connect to campus server.");
      setCoursesList([]);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Escape key closes whichever modal is active
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (editingCourse && !editSaving) {
        setEditingCourse(null);
      } else if (uploadMaterialCourse && !materialUploading) {
        setUploadMaterialCourse(null);
      } else if (viewStudentsCourse) {
        setViewStudentsCourse(null);
        setEnrolledStudents([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingCourse, editSaving, uploadMaterialCourse, materialUploading, viewStudentsCourse]);

  const semesterCategories = [
    "All",
    ...Array.from(new Set(coursesList.map((c) => c.semester).filter(Boolean))),
  ];

  const filteredCourses = coursesList.filter((course) => {
    const matchesCategory =
      selectedCategory === "All" || course.semester === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      String(course.name || "").toLowerCase().includes(q) ||
      String(course.code || "").toLowerCase().includes(q) ||
      String(course.shortCode || "").toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const handleOpenEdit = (course) => {
    setEditError("");
    setEditingCourse({
      code: course.code,
      name: course.name || "",
      semester: course.semester || "",
      room: course.room || "",
      schedule: course.schedule || "",
      time: course.time || "",
      credits: Number(course.credits ?? 0),
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingCourse || editSaving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setEditSaving(true);
    setEditError("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/courses/${encodeURIComponent(editingCourse.code)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: editingCourse.name,
            room: editingCourse.room,
            schedule: editingCourse.schedule,
            time: editingCourse.time,
            credits: Number(editingCourse.credits),
          }),
        }
      );

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update course details.");
      }

      setEditingCourse(null);
      setStatusMessage(data.message || "Course updated successfully.");
      setTimeout(() => setStatusMessage(""), 4500);
      fetchCourses();
    } catch (err) {
      setEditError(err.message || "Could not save course changes.");
    } finally {
      setEditSaving(false);
    }
  };

  const loadStudentsForCourse = async (course) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const requestId = activeStudentsRequestRef.current + 1;
    activeStudentsRequestRef.current = requestId;

    setViewStudentsCourse(course);
    setEnrolledStudents([]);
    setStudentsError("");
    setStudentsLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/courses/${encodeURIComponent(course.code)}/students`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (requestId !== activeStudentsRequestRef.current) return;

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !Array.isArray(data.students)) {
        throw new Error(data?.message || "Failed to load enrolled students.");
      }

      setEnrolledStudents(data.students);
    } catch (err) {
      if (requestId !== activeStudentsRequestRef.current) return;
      setStudentsError(err.message || "Unable to load student roster.");
      setEnrolledStudents([]);
    } finally {
      if (requestId === activeStudentsRequestRef.current) {
        setStudentsLoading(false);
      }
    }
  };

  const fetchMaterialsForCourse = async (courseCode) => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    setMaterialsLoading(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/courses/${encodeURIComponent(courseCode)}/materials`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.materials)) {
        setCourseMaterials(data.materials);
      } else {
        setCourseMaterials([]);
      }
    } catch {
      setCourseMaterials([]);
    } finally {
      setMaterialsLoading(false);
    }
  };

  const handleOpenUploadModal = (course) => {
    setUploadMaterialCourse(course);
    setMaterialTitle("");
    setMaterialType("Lecture Notes / PPT Slides");
    setMaterialFile(null);
    setMaterialError("");
    setCourseMaterials([]);
    fetchMaterialsForCourse(course.code);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setMaterialError("");
    if (!file) {
      setMaterialFile(null);
      return;
    }

    const ext = getFileExtension(file.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setMaterialFile(null);
      setMaterialError(
        "Unsupported file type. Allowed formats: PDF, PPT, PPTX, DOCX, XLSX, ZIP."
      );
      return;
    }

    if (file.size > MAX_MATERIAL_BYTES) {
      setMaterialFile(null);
      setMaterialError("File exceeds the 20 MB size limit.");
      return;
    }

    setMaterialFile(file);
  };

  const handleMaterialUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadMaterialCourse || materialUploading) return;

    const cleanTitle = materialTitle.trim();
    if (!cleanTitle) {
      setMaterialError("Please enter a material title.");
      return;
    }

    if (!materialFile) {
      setMaterialError(
        "Please select a file (PDF, PPT, PPTX, DOCX, XLSX, or ZIP, max 20 MB)."
      );
      return;
    }

    const ext = getFileExtension(materialFile.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setMaterialError(
        "Unsupported file type. Allowed formats: PDF, PPT, PPTX, DOCX, XLSX, ZIP."
      );
      return;
    }

    if (materialFile.size > MAX_MATERIAL_BYTES) {
      setMaterialError("File exceeds the 20 MB size limit.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setMaterialUploading(true);
    setMaterialError("");

    try {
      const formData = new FormData();
      formData.append("title", cleanTitle);
      formData.append("type", materialType);
      formData.append("materialFile", materialFile);

      const res = await fetch(
        `${API_BASE_URL}/faculty/courses/${encodeURIComponent(uploadMaterialCourse.code)}/materials`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to upload course notes.");
      }

      const uploadedCourseName = uploadMaterialCourse.name;
      setUploadMaterialCourse(null);
      setMaterialTitle("");
      setMaterialFile(null);
      setStatusMessage(
        data.message || `Uploaded notes for ${uploadedCourseName} successfully.`
      );
      setTimeout(() => setStatusMessage(""), 4500);
    } catch (err) {
      setMaterialError(err.message || "Error uploading course material.");
    } finally {
      setMaterialUploading(false);
    }
  };

  const handleDownloadCourseMaterial = async (mat) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/materials/${encodeURIComponent(mat.materialId)}/download`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        throw new Error("Could not download material file.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = mat.fileName || `${mat.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMaterialError(err.message || "Failed to download file.");
    }
  };

  const handleDeleteMaterial = async (mat) => {
    const token = localStorage.getItem("authToken");
    if (!token || !uploadMaterialCourse) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/materials/${encodeURIComponent(mat.materialId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to remove material.");
      }
      setCourseMaterials((prev) =>
        prev.filter((item) => item.materialId !== mat.materialId)
      );
    } catch (err) {
      setMaterialError(err.message || "Could not remove material.");
    }
  };

  if (loading) {
    return (
      <div className="fc-page">
        <div className="fc-state" role="status" aria-live="polite">
          <div className="fc-spinner" aria-hidden="true" />
          <h2>Loading Assigned Courses</h2>
          <p>Retrieving your teaching assignments and student rosters...</p>
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="fc-page">
        <div className="fc-state fc-state--error" role="alert">
          <AlertCircle size={32} className="fc-state-icon--error" />
          <h2>Could not load courses</h2>
          <p>{pageError}</p>
          <button type="button" className="fc-btn fc-btn--primary" onClick={fetchCourses}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fc-page">
      <header className="fc-header">
        <div>
          <p className="fc-kicker">FACULTY PORTAL</p>
          <h1>Assigned Courses &amp; Curriculum</h1>
          <p className="fc-subtitle">
            View your allocated courses, upload course notes, and inspect enrolled students.
          </p>
        </div>
      </header>

      {statusMessage && (
        <div className="fc-banner fc-banner--success" role="status">
          <CheckCircle2 size={18} />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="fc-toolbar">
        <div className="fc-search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search courses by code, name, or semester..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search assigned courses"
          />
        </div>

        <div className="fc-filter-chips">
          {semesterCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`fc-chip ${selectedCategory === cat ? "fc-chip--active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* COURSES GRID */}
      {filteredCourses.length === 0 ? (
        <div className="fc-state">
          <BookOpen size={36} className="fc-state-icon--muted" />
          <h2>
            {coursesList.length === 0
              ? "No assigned courses yet"
              : "No matching courses found"}
          </h2>
          <p>
            {coursesList.length === 0
              ? "Courses allocated to your account by an administrator will appear here."
              : "Try clearing your search or selecting another semester filter."}
          </p>
        </div>
      ) : (
        <div className="fc-grid">
          {filteredCourses.map((course) => {
            const pct = Math.max(0, Math.min(100, Number(course.progress ?? 0)));
            const studentsCount = Number(course.students ?? 0);
            const avgAttendance = Number(course.avgAttendance ?? 0);
            const lecturesTaken = Number(course.lecturesTaken ?? 0);
            const totalLectures = Number(course.totalLectures ?? 0);

            return (
              <article className="fc-card" key={course.code}>
                <div className="fc-card-top">
                  <div className="fc-course-meta">
                    <div className="fc-course-icon" aria-hidden="true">
                      <BookOpen size={24} />
                    </div>
                    <div>
                      <p className="fc-course-code">
                        {course.shortCode ? `${course.shortCode} · ` : ""}GTU {course.code}
                      </p>
                      <span className="fc-course-sem">
                        {course.semester || "Semester"} · {Number(course.credits ?? 0)} Credits
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="fc-icon-btn"
                    onClick={() => handleOpenEdit(course)}
                    title="Edit Course Schedule"
                    aria-label={`Edit ${course.name}`}
                  >
                    <Edit size={16} />
                  </button>
                </div>

                <h2 className="fc-course-title">{course.name}</h2>

                <div className="fc-progress-block">
                  <div className="fc-progress-labels">
                    <span>Curriculum Progress</span>
                    <strong>
                      {lecturesTaken} / {totalLectures} Lectures ({pct}%)
                    </strong>
                  </div>
                  <progress className="fc-progress" value={pct} max={100} />
                </div>

                <div className="fc-info-list">
                  <div>
                    <Users size={16} aria-hidden="true" />
                    <span>
                      <strong>{studentsCount}</strong> Enrolled (Avg. Attendance:{" "}
                      <strong>{avgAttendance}%</strong>)
                    </span>
                  </div>
                  <div>
                    <CalendarDays size={16} aria-hidden="true" />
                    <span>{course.schedule || "Schedule not set"}</span>
                  </div>
                  <div>
                    <Clock3 size={16} aria-hidden="true" />
                    <span>
                      {course.time || "Time TBA"}
                      {course.room ? ` (Room: ${course.room})` : ""}
                    </span>
                  </div>
                </div>

                <div className="fc-actions">
                  <button
                    type="button"
                    className="fc-btn fc-btn--primary fc-btn--full"
                    onClick={() => handleOpenUploadModal(course)}
                  >
                    <Upload size={16} aria-hidden="true" />
                    <span>Upload Notes</span>
                  </button>

                  <button
                    type="button"
                    className="fc-btn fc-btn--secondary fc-btn--full"
                    onClick={() => loadStudentsForCourse(course)}
                  >
                    <Users size={16} aria-hidden="true" />
                    <span>Students ({studentsCount})</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* EDIT COURSE MODAL */}
      {editingCourse && (
        <div
          className="fc-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fc-edit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !editSaving) setEditingCourse(null);
          }}
        >
          <div className="fc-modal">
            <div className="fc-modal-header">
              <div>
                <h2 id="fc-edit-title">Edit Course: {editingCourse.code}</h2>
                <p>{editingCourse.semester}</p>
              </div>
              <button
                type="button"
                className="fc-close-btn"
                onClick={() => !editSaving && setEditingCourse(null)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="fc-modal-body">
              {editError && (
                <div className="fc-banner fc-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="fc-field">
                <label htmlFor="fc-edit-name">Subject Full Name</label>
                <input
                  id="fc-edit-name"
                  type="text"
                  value={editingCourse.name}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="fc-form-row">
                <div className="fc-field">
                  <label htmlFor="fc-edit-room">Room / Lecture Hall</label>
                  <input
                    id="fc-edit-room"
                    type="text"
                    value={editingCourse.room}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, room: e.target.value })
                    }
                  />
                </div>

                <div className="fc-field">
                  <label htmlFor="fc-edit-credits">Credits</label>
                  <input
                    id="fc-edit-credits"
                    type="number"
                    min={0}
                    max={12}
                    value={editingCourse.credits}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, credits: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="fc-form-row">
                <div className="fc-field">
                  <label htmlFor="fc-edit-days">Weekly Days</label>
                  <input
                    id="fc-edit-days"
                    type="text"
                    value={editingCourse.schedule}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, schedule: e.target.value })
                    }
                  />
                </div>

                <div className="fc-field">
                  <label htmlFor="fc-edit-time">Time Slot</label>
                  <input
                    id="fc-edit-time"
                    type="text"
                    value={editingCourse.time}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, time: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="fc-modal-footer">
                <button
                  type="button"
                  className="fc-btn fc-btn--secondary"
                  onClick={() => setEditingCourse(null)}
                  disabled={editSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="fc-btn fc-btn--primary" disabled={editSaving}>
                  {editSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD NOTES MODAL */}
      {uploadMaterialCourse && (
        <div
          className="fc-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fc-upload-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !materialUploading) {
              setUploadMaterialCourse(null);
            }
          }}
        >
          <div className="fc-modal">
            <div className="fc-modal-header">
              <div>
                <h2 id="fc-upload-title">Upload Course Notes</h2>
                <p>
                  {uploadMaterialCourse.name} ({uploadMaterialCourse.code})
                </p>
              </div>
              <button
                type="button"
                className="fc-close-btn"
                onClick={() => !materialUploading && setUploadMaterialCourse(null)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleMaterialUploadSubmit} className="fc-modal-body">
              {materialError && (
                <div className="fc-banner fc-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{materialError}</span>
                </div>
              )}

              <div className="fc-field">
                <label htmlFor="fc-mat-title">Material Document Title</label>
                <input
                  id="fc-mat-title"
                  type="text"
                  placeholder="e.g. Unit 3: Lecture Notes & Slides"
                  value={materialTitle}
                  onChange={(e) => setMaterialTitle(e.target.value)}
                  required
                />
              </div>

              <div className="fc-field">
                <label htmlFor="fc-mat-type">Material Category</label>
                <select
                  id="fc-mat-type"
                  value={materialType}
                  onChange={(e) => setMaterialType(e.target.value)}
                >
                  <option>Lecture Notes / PPT Slides</option>
                  <option>Lab Manual &amp; Practical Codes</option>
                  <option>GTU Question Bank with Solutions</option>
                  <option>Reference Book Chapter / Paper</option>
                </select>
              </div>

              <div className="fc-field">
                <label htmlFor="fc-mat-file">
                  Select File (PDF, PPT, PPTX, DOCX, XLSX, ZIP — max 20 MB)
                </label>
                <input
                  id="fc-mat-file"
                  type="file"
                  accept=".pdf,.ppt,.pptx,.docx,.xlsx,.zip"
                  onChange={handleFileChange}
                />
                {materialFile && (
                  <small className="fc-file-hint">
                    Selected: {materialFile.name} ({(materialFile.size / 1024).toFixed(1)} KB)
                  </small>
                )}
              </div>

              <div className="fc-uploaded-section">
                <h3>Uploaded Notes for {uploadMaterialCourse.code}</h3>
                {materialsLoading ? (
                  <p className="fc-muted-text">Loading existing materials...</p>
                ) : courseMaterials.length === 0 ? (
                  <p className="fc-muted-text">No notes uploaded for this course yet.</p>
                ) : (
                  <div className="fc-uploaded-list">
                    {courseMaterials.map((mat) => (
                      <div className="fc-uploaded-item" key={mat.materialId}>
                        <div className="fc-uploaded-meta">
                          <FileText size={16} aria-hidden="true" />
                          <div>
                            <strong>{mat.title}</strong>
                            <span>
                              {mat.fileName} · {mat.size}
                            </span>
                          </div>
                        </div>
                        <div className="fc-uploaded-actions">
                          <button
                            type="button"
                            className="fc-icon-btn"
                            onClick={() => handleDownloadCourseMaterial(mat)}
                            title="Download"
                            aria-label={`Download ${mat.title}`}
                          >
                            <Download size={14} />
                          </button>
                          <button
                            type="button"
                            className="fc-icon-btn fc-icon-btn--danger"
                            onClick={() => handleDeleteMaterial(mat)}
                            title="Remove"
                            aria-label={`Delete ${mat.title}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="fc-modal-footer">
                <button
                  type="button"
                  className="fc-btn fc-btn--secondary"
                  onClick={() => setUploadMaterialCourse(null)}
                  disabled={materialUploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="fc-btn fc-btn--primary"
                  disabled={materialUploading}
                >
                  {materialUploading ? "Uploading..." : "Upload Notes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW STUDENTS ROSTER MODAL */}
      {viewStudentsCourse && (
        <div
          className="fc-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fc-students-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setViewStudentsCourse(null);
              setEnrolledStudents([]);
            }
          }}
        >
          <div className="fc-modal fc-modal--wide">
            <div className="fc-modal-header">
              <div>
                <h2 id="fc-students-title">
                  Enrolled Students — {viewStudentsCourse.shortCode || viewStudentsCourse.code}
                </h2>
                <p>
                  {viewStudentsCourse.name} ·{" "}
                  {studentsLoading
                    ? "Loading roster..."
                    : `${enrolledStudents.length} Students`}
                </p>
              </div>
              <button
                type="button"
                className="fc-close-btn"
                onClick={() => {
                  setViewStudentsCourse(null);
                  setEnrolledStudents([]);
                }}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="fc-modal-body">
              {studentsLoading ? (
                <div className="fc-state fc-state--compact" role="status">
                  <div className="fc-spinner" aria-hidden="true" />
                  <p>Loading enrolled students for {viewStudentsCourse.code}...</p>
                </div>
              ) : studentsError ? (
                <div className="fc-banner fc-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{studentsError}</span>
                  <button
                    type="button"
                    className="fc-btn fc-btn--secondary fc-btn--sm"
                    onClick={() => loadStudentsForCourse(viewStudentsCourse)}
                  >
                    Retry
                  </button>
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="fc-state fc-state--compact">
                  <Users size={28} className="fc-state-icon--muted" />
                  <p>No students enrolled in this course.</p>
                </div>
              ) : (
                <div className="fc-table-wrap">
                  <table className="fc-table">
                    <thead>
                      <tr>
                        <th>Enrollment</th>
                        <th>Student Name</th>
                        <th>Attendance</th>
                        <th>Internal Score</th>
                        <th>Standing</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledStudents.map((st) => (
                        <tr key={st.roll}>
                          <td>
                            <code>{st.roll}</code>
                          </td>
                          <td>
                            <strong>{st.name}</strong>
                          </td>
                          <td>{st.attendance}</td>
                          <td>{st.internalMarks}</td>
                          <td>
                            <span
                              className={`fc-status-pill ${
                                st.status === "Good"
                                  ? "fc-status-pill--good"
                                  : "fc-status-pill--warn"
                              }`}
                            >
                              {st.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="fc-modal-footer">
                <button
                  type="button"
                  className="fc-btn fc-btn--secondary"
                  onClick={() => {
                    setViewStudentsCourse(null);
                    setEnrolledStudents([]);
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyCourses;
