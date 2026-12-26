import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Ban,
  CheckCircle2,
  X,
  Download,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminCourses.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function AdminCourses() {
  const navigate = useNavigate();

  const [coursesList, setCoursesList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facultyOptions, setFacultyOptions] = useState([]);
  const [summary, setSummary] = useState({
    totalCourses: 0,
    activeCourses: 0,
    totalCredits: 0,
    departmentsCount: 0,
  });

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });
  const [busyCode, setBusyCode] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    department: "",
    semester: 1,
    credits: 4,
    facultyId: "",
    status: "Active",
  });

  const fetchCourses = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }
    const role = storedUser?.role || localStorage.getItem("userRole");
    if (!token || (role && role !== "admin")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/courses`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load GTU courses.");
      }

      setCoursesList(Array.isArray(data.courses) ? data.courses : []);
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setFacultyOptions(
        Array.isArray(data.facultyOptions) ? data.facultyOptions : []
      );
      setSummary(
        data.summary || {
          totalCourses: 0,
          activeCourses: 0,
          totalCredits: 0,
          departmentsCount: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Failed to load courses from server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showModal && !saving) {
        setShowModal(false);
        setEditingCourse(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving]);

  const activeDepartments = departments.filter((d) => d.status !== "Inactive");

  const openAddModal = () => {
    setEditingCourse(null);
    setModalError("");
    setFormData({
      code: "",
      name: "",
      department: activeDepartments[0]?.name || departments[0]?.name || "",
      semester: 1,
      credits: 4,
      facultyId: facultyOptions[0]?.facultyId || "",
      status: "Active",
    });
    setShowModal(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setModalError("");
    setFormData({
      code: course.code || "",
      name: course.name || "",
      department:
        course.department ||
        activeDepartments[0]?.name ||
        departments[0]?.name ||
        "",
      semester: Number(course.semester || 1),
      credits: Number(course.credits || 4),
      facultyId: course.facultyId || facultyOptions[0]?.facultyId || "",
      status: course.status || "Active",
    });
    setShowModal(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (saving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.code.trim() || !formData.name.trim() || !formData.department || !formData.facultyId) {
      setModalError(
        "Please enter Course Code, Title, Department, and Assigned Faculty."
      );
      return;
    }

    setSaving(true);
    setModalError("");
    setStatusBanner({ type: "", text: "" });

    try {
      const url = editingCourse
        ? `${API_BASE_URL}/admin/courses/${encodeURIComponent(editingCourse.code)}`
        : `${API_BASE_URL}/admin/courses`;

      const res = await fetch(url, {
        method: editingCourse ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: formData.code.trim().toUpperCase(),
          name: formData.name.trim(),
          department: formData.department,
          semester: Number(formData.semester),
          credits: Number(formData.credits),
          facultyId: formData.facultyId,
          status: formData.status,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save course.");
      }

      setShowModal(false);
      setEditingCourse(null);
      setStatusBanner({
        type: "success",
        text: data.message || "Course saved successfully.",
      });
      fetchCourses();
    } catch (err) {
      setModalError(err.message || "Could not save course.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (course) => {
    if (busyCode) return;
    if (
      !window.confirm(
        `Deactivate course "${course.name}" (${course.code})? Historical marks and attendance remain preserved.`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setBusyCode(course.code);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/courses/${encodeURIComponent(course.code)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not deactivate course.");
      }

      setStatusBanner({
        type: "success",
        text: data.message || `Course ${course.code} deactivated.`,
      });
      fetchCourses();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to deactivate course.",
      });
    } finally {
      setBusyCode("");
    }
  };

  const handleReactivate = async (course) => {
    if (busyCode) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setBusyCode(course.code);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/courses/${encodeURIComponent(course.code)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: course.name,
            department: course.department,
            semester: Number(course.semester),
            credits: Number(course.credits),
            facultyId: course.facultyId || facultyOptions[0]?.facultyId || "",
            status: "Active",
          }),
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not reactivate course.");
      }

      setStatusBanner({
        type: "success",
        text: `Course ${course.name} (${course.code}) reactivated.`,
      });
      fetchCourses();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to reactivate course.",
      });
    } finally {
      setBusyCode("");
    }
  };

  const filteredCourses = coursesList.filter((c) => {
    const matchesDept = deptFilter === "All" || c.department === deptFilter;
    const matchesStatus = statusFilter === "All" || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (c.name || "").toLowerCase().includes(q) ||
      (c.code || "").toLowerCase().includes(q) ||
      (c.faculty || "").toLowerCase().includes(q) ||
      (c.facultyId || "").toLowerCase().includes(q);
    return matchesDept && matchesStatus && matchesSearch;
  });

  const handleDownloadDirectory = () => {
    const rowsHtml = filteredCourses
      .map(
        (c) => `
        <tr>
          <td>${escapeHtml(c.code)}</td>
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td>${escapeHtml(c.department)}</td>
          <td>Semester ${escapeHtml(c.semester)}</td>
          <td>${escapeHtml(c.credits)}</td>
          <td>${escapeHtml(c.faculty || "Unassigned")}${
          c.facultyId ? ` (${escapeHtml(c.facultyId)})` : ""
        }</td>
          <td>${escapeHtml(c.status)}</td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CKPCET GTU Curriculum Directory</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 30px; line-height: 1.5; }
    h1 { color: #0b3c7a; margin: 0 0 4px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 9px 10px; text-align: left; font-size: 13px; }
    th { background: #0b3c7a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>C. K. Pithawala College of Engineering &amp; Technology</h1>
  <div class="meta">GTU Course Directory (Code: 009) · Department: ${escapeHtml(deptFilter)} · Courses: ${escapeHtml(filteredCourses.length)} · Exported: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
  <table>
    <thead>
      <tr>
        <th>GTU Code</th>
        <th>Course Title</th>
        <th>Department</th>
        <th>Semester</th>
        <th>Credits</th>
        <th>Assigned Faculty</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="7">No courses found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

    downloadBlob(
      `CKPCET_Courses_Directory_${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
  };

  if (loading && coursesList.length === 0) {
    return (
      <div className="acrs-page">
        <div className="acrs-state" role="status">
          <div className="acrs-spinner" aria-hidden="true" />
          <p>Loading GTU courses from PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (error && coursesList.length === 0) {
    return (
      <div className="acrs-page">
        <div className="acrs-state acrs-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load courses</h2>
          <p>{error}</p>
          <button
            type="button"
            className="acrs-btn acrs-btn--primary"
            onClick={fetchCourses}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="acrs-page">
      <header className="acrs-header">
        <div>
          <p className="acrs-kicker">Admin Portal · GTU Code 009</p>
          <h1>GTU Curriculum &amp; Course Management</h1>
          <p className="acrs-subtitle">
            Manage official GTU course codes, semester credits, department allocation, and faculty assignments.
          </p>
        </div>

        <div className="acrs-header-actions">
          <button
            type="button"
            className="acrs-btn acrs-btn--outline"
            onClick={handleDownloadDirectory}
            disabled={filteredCourses.length === 0}
          >
            <Download size={16} />
            Download Directory
          </button>

          <button
            type="button"
            className="acrs-btn acrs-btn--primary"
            onClick={openAddModal}
          >
            <Plus size={16} />
            Add Course
          </button>
        </div>
      </header>

      {statusBanner.text && (
        <div
          className={`acrs-banner ${
            statusBanner.type === "error" ? "acrs-banner--error" : "acrs-banner--success"
          }`}
          role={statusBanner.type === "error" ? "alert" : "status"}
        >
          {statusBanner.type === "error" ? (
            <AlertCircle size={17} />
          ) : (
            <CheckCircle2 size={17} />
          )}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="acrs-banner-close"
            onClick={() => setStatusBanner({ type: "", text: "" })}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <section className="acrs-stats-grid" aria-label="Courses summary">
        <div className="acrs-stat-card">
          <span className="acrs-stat-label">Total Courses</span>
          <strong className="acrs-stat-value">{summary.totalCourses}</strong>
        </div>
        <div className="acrs-stat-card">
          <span className="acrs-stat-label">Active Courses</span>
          <strong className="acrs-stat-value acrs-stat-value--green">
            {summary.activeCourses}
          </strong>
        </div>
        <div className="acrs-stat-card">
          <span className="acrs-stat-label">Active Credit Points</span>
          <strong className="acrs-stat-value">{summary.totalCredits}</strong>
        </div>
        <div className="acrs-stat-card">
          <span className="acrs-stat-label">Departments Covered</span>
          <strong className="acrs-stat-value">{summary.departmentsCount}</strong>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="acrs-toolbar">
        <div className="acrs-search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by GTU code, course title, or faculty..."
            aria-label="Search courses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="acrs-filters">
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.code || d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* TABLE */}
      {filteredCourses.length === 0 ? (
        <div className="acrs-state">
          <BookOpen size={36} className="acrs-muted-icon" />
          <h2>No courses found</h2>
          <p>
            {coursesList.length === 0
              ? 'Click "Add Course" to create an official GTU course record.'
              : "No courses match your current search or filter."}
          </p>
        </div>
      ) : (
        <div className="acrs-table-card">
          <div className="acrs-table-wrap">
            <table className="acrs-table">
              <thead>
                <tr>
                  <th>GTU Code</th>
                  <th>Course Title</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Credits</th>
                  <th>Assigned Faculty</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCourses.map((course) => {
                  const isActive = course.status !== "Inactive";
                  const isBusy = busyCode === course.code;
                  return (
                    <tr key={course.code}>
                      <td>
                        <code className="acrs-code">{course.code}</code>
                      </td>
                      <td>
                        <strong className="acrs-name">{course.name}</strong>
                      </td>
                      <td>{course.department}</td>
                      <td>Semester {course.semester}</td>
                      <td>
                        <span className="acrs-chip">{course.credits} Credits</span>
                      </td>
                      <td>
                        {course.faculty ? (
                          <span>
                            {course.faculty}
                            {course.facultyId && (
                              <span className="acrs-fac-id"> ({course.facultyId})</span>
                            )}
                          </span>
                        ) : (
                          <span className="acrs-muted">Unassigned</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`acrs-status-badge ${
                            isActive ? "acrs-status--active" : "acrs-status--inactive"
                          }`}
                        >
                          {course.status}
                        </span>
                      </td>
                      <td>
                        <div className="acrs-actions">
                          <button
                            type="button"
                            className="acrs-icon-btn acrs-icon-btn--edit"
                            onClick={() => openEditModal(course)}
                            title="Edit Course"
                            aria-label={`Edit ${course.code}`}
                            disabled={isBusy}
                          >
                            <Pencil size={15} />
                          </button>

                          {isActive ? (
                            <button
                              type="button"
                              className="acrs-icon-btn acrs-icon-btn--deactivate"
                              onClick={() => handleDeactivate(course)}
                              title="Deactivate Course"
                              aria-label={`Deactivate ${course.code}`}
                              disabled={isBusy}
                            >
                              <Ban size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="acrs-icon-btn acrs-icon-btn--activate"
                              onClick={() => handleReactivate(course)}
                              title="Reactivate Course"
                              aria-label={`Reactivate ${course.code}`}
                              disabled={isBusy}
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT COURSE MODAL */}
      {showModal && (
        <div
          className="acrs-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="acrs-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowModal(false);
              setEditingCourse(null);
            }
          }}
        >
          <div className="acrs-modal">
            <div className="acrs-modal-header">
              <div>
                <h2 id="acrs-modal-title">
                  {editingCourse ? "Edit Course Syllabus" : "Add Official GTU Course"}
                </h2>
                <p>
                  {editingCourse
                    ? `Course Code: ${editingCourse.code}`
                    : "Enter official GTU course code manually. Duplicate codes are rejected."}
                </p>
              </div>
              <button
                type="button"
                className="acrs-close-btn"
                onClick={() => {
                  if (!saving) {
                    setShowModal(false);
                    setEditingCourse(null);
                  }
                }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="acrs-modal-body">
              {modalError && (
                <div className="acrs-banner acrs-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="acrs-field-row">
                <div className="acrs-field">
                  <label htmlFor="acrs-code">Official GTU Code</label>
                  <input
                    id="acrs-code"
                    type="text"
                    placeholder="e.g. 3150710"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    disabled={saving || Boolean(editingCourse)}
                    required
                  />
                </div>

                <div className="acrs-field">
                  <label htmlFor="acrs-name">Course Title</label>
                  <input
                    id="acrs-name"
                    type="text"
                    placeholder="e.g. Computer Networks"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    disabled={saving}
                    required
                  />
                </div>
              </div>

              <div className="acrs-field-row acrs-field-row--3">
                <div className="acrs-field">
                  <label htmlFor="acrs-dept">Department</label>
                  <select
                    id="acrs-dept"
                    value={formData.department}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }))
                    }
                    disabled={saving}
                    required
                  >
                    {activeDepartments.length === 0 ? (
                      <option value="">No active departments available</option>
                    ) : (
                      activeDepartments.map((d) => (
                        <option key={d.code || d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="acrs-field">
                  <label htmlFor="acrs-sem">Semester</label>
                  <select
                    id="acrs-sem"
                    value={String(formData.semester)}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        semester: Number(e.target.value),
                      }))
                    }
                    disabled={saving}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <option key={sem} value={String(sem)}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="acrs-field">
                  <label htmlFor="acrs-credits">Credits</label>
                  <input
                    id="acrs-credits"
                    type="number"
                    min="1"
                    max="10"
                    value={formData.credits}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        credits: Number(e.target.value),
                      }))
                    }
                    disabled={saving}
                    required
                  />
                </div>
              </div>

              <div className="acrs-field-row">
                <div className="acrs-field">
                  <label htmlFor="acrs-faculty">Assigned Faculty (by ID)</label>
                  <select
                    id="acrs-faculty"
                    value={formData.facultyId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        facultyId: e.target.value,
                      }))
                    }
                    disabled={saving}
                    required
                  >
                    {facultyOptions.length === 0 ? (
                      <option value="">No active faculty loaded</option>
                    ) : (
                      facultyOptions.map((f) => (
                        <option key={f.facultyId} value={f.facultyId}>
                          {f.name} ({f.facultyId}) — {f.department}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {editingCourse && (
                  <div className="acrs-field">
                    <label htmlFor="acrs-status">Status</label>
                    <select
                      id="acrs-status"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                      disabled={saving}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="acrs-modal-footer">
                <button
                  type="button"
                  className="acrs-btn acrs-btn--outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCourse(null);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="acrs-btn acrs-btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCourse
                    ? "Save Changes"
                    : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCourses;
