import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  UserX,
  UserCheck,
  Users,
  X,
  Download,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./Students.css";

const PAGE_LIMIT = 10;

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

function Students() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0 });
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });
  const [exporting, setExporting] = useState(false);
  const [actionBusyEnrollment, setActionBusyEnrollment] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    enrollment: "",
    email: "",
    mobile: "",
    department: "",
    semester: "1",
    division: "A",
    status: "Active",
  });

  const fetchStudents = useCallback(async () => {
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
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });
      if (deptFilter !== "All") params.set("department", deptFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`${API_BASE_URL}/admin/students?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load student records.");
      }

      const deptList = Array.isArray(data.departments) ? data.departments : [];
      setDepartments(deptList);
      setStudents(Array.isArray(data.students) ? data.students : []);
      setSummary(data.summary || { total: 0, active: 0, inactive: 0 });
      setTotalFiltered(Number(data.total ?? 0));
      setTotalPages(Number(data.totalPages ?? 1));
    } catch (err) {
      setError(err.message || "Failed to connect to campus database.");
    } finally {
      setLoading(false);
    }
  }, [navigate, page, deptFilter, statusFilter, search]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showModal && !saving) {
        setShowModal(false);
        setEditingStudent(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving]);

  const openAddModal = () => {
    setEditingStudent(null);
    setModalError("");
    setFormData({
      name: "",
      enrollment: "",
      email: "",
      mobile: "",
      department: departments[0]?.name || "",
      semester: "1",
      division: "A",
      status: "Active",
    });
    setShowModal(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setModalError("");
    setFormData({
      name: student.name || "",
      enrollment: student.enrollment || "",
      email: student.email || "",
      mobile: student.mobile || "",
      department: student.department || departments[0]?.name || "",
      semester: String(student.semester || 1),
      division: student.division || "A",
      status: student.status || "Active",
    });
    setShowModal(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (saving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.name.trim() || !formData.enrollment.trim() || !formData.email.trim()) {
      setModalError("Please fill in Student Name, Enrollment Number, and Email.");
      return;
    }

    setSaving(true);
    setModalError("");
    setStatusBanner({ type: "", text: "" });

    try {
      const payload = {
        name: formData.name.trim(),
        enrollment: formData.enrollment.trim(),
        email: formData.email.trim(),
        mobile: formData.mobile.trim(),
        department: formData.department,
        semester: Number(formData.semester),
        division: formData.division,
        status: formData.status,
      };

      const url = editingStudent
        ? `${API_BASE_URL}/admin/students/${encodeURIComponent(editingStudent.enrollment)}`
        : `${API_BASE_URL}/admin/students`;

      const res = await fetch(url, {
        method: editingStudent ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save student record.");
      }

      setShowModal(false);
      setEditingStudent(null);
      setStatusBanner({
        type: "success",
        text: data.message || "Student record saved in database.",
      });
      fetchStudents();
    } catch (err) {
      setModalError(err.message || "Unable to save student changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (student) => {
    if (actionBusyEnrollment) return;
    if (
      !window.confirm(
        `Deactivate student "${student.name}" (${student.enrollment})? Their marks, attendance, and fee history will be preserved.`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setActionBusyEnrollment(student.enrollment);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/students/${encodeURIComponent(student.enrollment)}`,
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
        throw new Error(data?.message || "Could not deactivate student.");
      }

      setStatusBanner({
        type: "success",
        text: data.message || `Student ${student.name} deactivated.`,
      });
      fetchStudents();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to deactivate student.",
      });
    } finally {
      setActionBusyEnrollment("");
    }
  };

  const handleReactivate = async (student) => {
    if (actionBusyEnrollment) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setActionBusyEnrollment(student.enrollment);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/students/${encodeURIComponent(student.enrollment)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: student.name,
            email: student.email,
            mobile: student.mobile || "",
            department: student.department,
            semester: student.semester,
            division: student.division || "A",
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
        throw new Error(data?.message || "Could not reactivate student.");
      }

      setStatusBanner({
        type: "success",
        text: `Student ${student.name} (${student.enrollment}) reactivated.`,
      });
      fetchStudents();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to reactivate student.",
      });
    } finally {
      setActionBusyEnrollment("");
    }
  };

  const handleDownloadReport = async () => {
    if (exporting) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setExporting(true);
    try {
      const params = new URLSearchParams({ limit: "all" });
      if (deptFilter !== "All") params.set("department", deptFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`${API_BASE_URL}/admin/students?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to export directory.");
      }

      const exportRows = Array.isArray(data.students) ? data.students : [];
      const rowsHtml = exportRows
        .map(
          (s) => `
          <tr>
            <td>${escapeHtml(s.enrollment)}</td>
            <td>${escapeHtml(s.name)}</td>
            <td>${escapeHtml(s.email)}</td>
            <td>${escapeHtml(s.department)}</td>
            <td>Sem ${escapeHtml(s.semester)} (${escapeHtml(s.division)})</td>
            <td>${escapeHtml(Number(s.cpi ?? 0).toFixed(2))}</td>
            <td>${escapeHtml(Number(s.attendance ?? 0))}%</td>
            <td>${escapeHtml(s.status)}</td>
          </tr>`
        )
        .join("");

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CKPCET Student Directory Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 30px; line-height: 1.5; }
    h1 { color: #0b3c7a; margin: 0 0 4px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
    th { background: #0b3c7a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>C. K. Pithawala College of Engineering &amp; Technology</h1>
  <div class="meta">Student Directory Report (GTU Code: 009) · Department: ${escapeHtml(deptFilter)} · Status: ${escapeHtml(statusFilter)} · Records: ${escapeHtml(exportRows.length)}</div>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Name</th>
        <th>Email</th>
        <th>Department</th>
        <th>Semester &amp; Div</th>
        <th>CPI</th>
        <th>Attendance</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="8">No matching students found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

      downloadBlob(
        `CKPCET_Student_Directory_${new Date().toISOString().slice(0, 10)}.html`,
        html
      );
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to generate student report.",
      });
    } finally {
      setExporting(false);
    }
  };

  if (loading && students.length === 0 && departments.length === 0) {
    return (
      <div className="astu-page">
        <div className="astu-state" role="status">
          <div className="astu-spinner" aria-hidden="true" />
          <p>Loading student directory from PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (error && students.length === 0) {
    return (
      <div className="astu-page">
        <div className="astu-state astu-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load student directory</h2>
          <p>{error}</p>
          <button
            type="button"
            className="astu-btn astu-btn--primary"
            onClick={fetchStudents}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="astu-page">
      <header className="astu-header">
        <div>
          <p className="astu-kicker">Admin Portal · GTU Code 009</p>
          <h1>Student Directory &amp; Enrollment</h1>
          <p className="astu-subtitle">
            Manage admissions, academic standing, department placement, and account activation status.
          </p>
        </div>

        <div className="astu-header-actions">
          <button
            type="button"
            className="astu-btn astu-btn--outline"
            onClick={handleDownloadReport}
            disabled={exporting}
          >
            <Download size={16} />
            {exporting ? "Preparing..." : "Download Report"}
          </button>

          <button
            type="button"
            className="astu-btn astu-btn--primary"
            onClick={openAddModal}
          >
            <Plus size={16} />
            Add New Student
          </button>
        </div>
      </header>

      {statusBanner.text && (
        <div
          className={`astu-banner ${
            statusBanner.type === "error" ? "astu-banner--error" : "astu-banner--success"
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
            className="astu-banner-close"
            onClick={() => setStatusBanner({ type: "", text: "" })}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SUMMARY STATS */}
      <section className="astu-stats-grid" aria-label="Student directory totals">
        <div className="astu-stat-card">
          <span className="astu-stat-label">Total Students</span>
          <strong className="astu-stat-value">{summary.total}</strong>
        </div>
        <div className="astu-stat-card">
          <span className="astu-stat-label">Active Enrollment</span>
          <strong className="astu-stat-value astu-stat-value--green">
            {summary.active}
          </strong>
        </div>
        <div className="astu-stat-card">
          <span className="astu-stat-label">Inactive / Deactivated</span>
          <strong className="astu-stat-value astu-stat-value--amber">
            {summary.inactive}
          </strong>
        </div>
        <div className="astu-stat-card">
          <span className="astu-stat-label">Departments</span>
          <strong className="astu-stat-value">{departments.length}</strong>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="astu-toolbar">
        <div className="astu-search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by name, enrollment, email, or department..."
            aria-label="Search students"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="astu-filters">
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* STUDENTS TABLE */}
      {students.length === 0 ? (
        <div className="astu-state">
          <Users size={36} className="astu-muted-icon" />
          <h2>No students found</h2>
          <p>
            {summary.total === 0
              ? 'Click "Add New Student" to register the first student record.'
              : "No students match your current search or department filter."}
          </p>
        </div>
      ) : (
        <div className="astu-table-card">
          <div className="astu-table-wrap">
            <table className="astu-table">
              <thead>
                <tr>
                  <th>Enrollment No.</th>
                  <th>Student Details</th>
                  <th>Department</th>
                  <th>Semester &amp; Div</th>
                  <th>CPI &amp; Attendance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const cpiNum = Number(student.cpi ?? 0);
                  const attNum = Number(student.attendance ?? 0);
                  const isActive = student.status !== "Inactive";
                  const isBusy = actionBusyEnrollment === student.enrollment;
                  return (
                    <tr key={student.enrollment}>
                      <td>
                        <code className="astu-code">{student.enrollment}</code>
                      </td>
                      <td>
                        <strong className="astu-stu-name">{student.name}</strong>
                        <div className="astu-stu-email">{student.email}</div>
                        {student.mobile && (
                          <div className="astu-stu-phone">{student.mobile}</div>
                        )}
                      </td>
                      <td>{student.department}</td>
                      <td>
                        Sem {student.semester} ({student.division})
                      </td>
                      <td>
                        <div className="astu-metric-pills">
                          <span className="astu-pill astu-pill--neutral">
                            CPI: {cpiNum.toFixed(2)}
                          </span>
                          <span
                            className={`astu-pill ${
                              attNum >= 75 ? "astu-pill--good" : "astu-pill--low"
                            }`}
                          >
                            {attNum}% Att
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`astu-status-badge ${
                            isActive ? "astu-status--active" : "astu-status--inactive"
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td>
                        <div className="astu-actions">
                          <button
                            type="button"
                            className="astu-icon-btn astu-icon-btn--edit"
                            onClick={() => openEditModal(student)}
                            title="Edit student"
                            aria-label={`Edit ${student.name}`}
                            disabled={isBusy}
                          >
                            <Pencil size={15} />
                          </button>

                          {isActive ? (
                            <button
                              type="button"
                              className="astu-icon-btn astu-icon-btn--deactivate"
                              onClick={() => handleDeactivate(student)}
                              title="Deactivate student"
                              aria-label={`Deactivate ${student.name}`}
                              disabled={isBusy}
                            >
                              <UserX size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="astu-icon-btn astu-icon-btn--activate"
                              onClick={() => handleReactivate(student)}
                              title="Reactivate student"
                              aria-label={`Reactivate ${student.name}`}
                              disabled={isBusy}
                            >
                              <UserCheck size={15} />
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

          {/* PAGINATION */}
          <div className="astu-pagination">
            <span className="astu-page-info">
              Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> (
              {totalFiltered} matching records)
            </span>
            <div className="astu-page-controls">
              <button
                type="button"
                className="astu-btn astu-btn--outline astu-btn--sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={15} />
                Previous
              </button>
              <button
                type="button"
                className="astu-btn astu-btn--outline astu-btn--sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT STUDENT MODAL */}
      {showModal && (
        <div
          className="astu-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="astu-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowModal(false);
              setEditingStudent(null);
            }
          }}
        >
          <div className="astu-modal">
            <div className="astu-modal-header">
              <div>
                <h2 id="astu-modal-title">
                  {editingStudent ? "Edit Student Record" : "Register New Student"}
                </h2>
                <p>
                  {editingStudent
                    ? `Enrollment: ${editingStudent.enrollment}`
                    : "New student enrollment is stored in PostgreSQL."}
                </p>
              </div>
              <button
                type="button"
                className="astu-close-btn"
                onClick={() => {
                  if (!saving) {
                    setShowModal(false);
                    setEditingStudent(null);
                  }
                }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="astu-modal-body">
              {modalError && (
                <div className="astu-banner astu-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="astu-field-row">
                <div className="astu-field">
                  <label htmlFor="astu-name">Student Full Name</label>
                  <input
                    id="astu-name"
                    type="text"
                    placeholder="e.g. Dharmesh Patel"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    disabled={saving}
                    required
                  />
                </div>

                <div className="astu-field">
                  <label htmlFor="astu-enr">Enrollment Number</label>
                  <input
                    id="astu-enr"
                    type="text"
                    placeholder="e.g. 240090116038"
                    value={formData.enrollment}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        enrollment: e.target.value,
                      }))
                    }
                    disabled={saving || Boolean(editingStudent)}
                    required
                  />
                </div>
              </div>

              <div className="astu-field-row">
                <div className="astu-field">
                  <label htmlFor="astu-email">College Email</label>
                  <input
                    id="astu-email"
                    type="email"
                    placeholder="enrollment@ckpcet.ac.in"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    disabled={saving}
                    required
                  />
                </div>

                <div className="astu-field">
                  <label htmlFor="astu-mobile">Mobile Number (Optional)</label>
                  <input
                    id="astu-mobile"
                    type="tel"
                    placeholder="Enter student phone number"
                    value={formData.mobile}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, mobile: e.target.value }))
                    }
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="astu-field-row astu-field-row--3">
                <div className="astu-field">
                  <label htmlFor="astu-dept">Department</label>
                  <select
                    id="astu-dept"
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
                    {departments.length === 0 ? (
                      <option value="">No departments loaded</option>
                    ) : (
                      departments.map((d) => (
                        <option key={d.code || d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="astu-field">
                  <label htmlFor="astu-sem">Semester</label>
                  <select
                    id="astu-sem"
                    value={formData.semester}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, semester: e.target.value }))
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

                <div className="astu-field">
                  <label htmlFor="astu-div">Division</label>
                  <select
                    id="astu-div"
                    value={formData.division}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, division: e.target.value }))
                    }
                    disabled={saving}
                  >
                    <option value="A">Div A</option>
                    <option value="B">Div B</option>
                    <option value="C">Div C</option>
                  </select>
                </div>
              </div>

              <div className="astu-field-row">
                <div className="astu-field">
                  <label htmlFor="astu-status">Account Status</label>
                  <select
                    id="astu-status"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    disabled={saving}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="astu-readonly-metrics">
                  <span>Calculated Academic Metrics (Read-Only)</span>
                  <strong>
                    CPI:{" "}
                    {editingStudent
                      ? Number(editingStudent.cpi ?? 0).toFixed(2)
                      : "0.00"}{" "}
                    · Attendance:{" "}
                    {editingStudent
                      ? `${Number(editingStudent.attendance ?? 0)}%`
                      : "0%"}
                  </strong>
                  <small>
                    Derived automatically from marks, exam results, and attendance records.
                  </small>
                </div>
              </div>

              <div className="astu-modal-footer">
                <button
                  type="button"
                  className="astu-btn astu-btn--outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditingStudent(null);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="astu-btn astu-btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingStudent
                    ? "Save Changes"
                    : "Register Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Students;
