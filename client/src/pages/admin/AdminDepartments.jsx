import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  Search,
  Pencil,
  Ban,
  CheckCircle2,
  X,
  FlaskConical,
  Download,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminDepartments.css";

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

function AdminDepartments() {
  const navigate = useNavigate();

  const [deptList, setDeptList] = useState([]);
  const [facultyOptions, setFacultyOptions] = useState([]);
  const [summary, setSummary] = useState({
    totalDepartments: 0,
    activeDepartments: 0,
    totalFaculty: 0,
    totalStudents: 0,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    hodFacultyId: "",
    intake: 60,
    labs: 0,
    status: "Active",
  });

  const fetchDepartments = useCallback(async () => {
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
      const res = await fetch(`${API_BASE_URL}/admin/departments`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load departments.");
      }

      setDeptList(Array.isArray(data.departments) ? data.departments : []);
      setFacultyOptions(
        Array.isArray(data.facultyOptions) ? data.facultyOptions : []
      );
      setSummary(
        data.summary || {
          totalDepartments: 0,
          activeDepartments: 0,
          totalFaculty: 0,
          totalStudents: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Failed to fetch departments from server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showModal && !saving) {
        setShowModal(false);
        setEditingDept(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving]);

  const openAddModal = () => {
    setEditingDept(null);
    setModalError("");
    setFormData({
      code: "",
      name: "",
      hodFacultyId: facultyOptions[0]?.facultyId || "",
      intake: 60,
      labs: 0,
      status: "Active",
    });
    setShowModal(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setModalError("");
    const matchedFac =
      dept.hodFacultyId ||
      facultyOptions.find(
        (f) => f.name.toLowerCase() === String(dept.hod || "").toLowerCase()
      )?.facultyId ||
      facultyOptions[0]?.facultyId ||
      "";
    setFormData({
      code: dept.code || dept.id || "",
      name: dept.name || "",
      hodFacultyId: matchedFac,
      intake: Number(dept.intake || 60),
      labs: Number(dept.labs ?? 0),
      status: dept.status || "Active",
    });
    setShowModal(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (saving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.code.trim() || !formData.name.trim() || !formData.hodFacultyId) {
      setModalError(
        "Please provide Department Code, Name, and select a Head of Department."
      );
      return;
    }

    setSaving(true);
    setModalError("");
    setStatusBanner({ type: "", text: "" });

    try {
      const url = editingDept
        ? `${API_BASE_URL}/admin/departments/${encodeURIComponent(editingDept.code || editingDept.id)}`
        : `${API_BASE_URL}/admin/departments`;

      const res = await fetch(url, {
        method: editingDept ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: formData.code.trim().toUpperCase(),
          name: formData.name.trim(),
          hodFacultyId: formData.hodFacultyId,
          intake: Number(formData.intake),
          labs: Number(formData.labs),
          status: formData.status,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save department.");
      }

      setShowModal(false);
      setEditingDept(null);
      setStatusBanner({
        type: "success",
        text: data.message || "Department saved successfully.",
      });
      fetchDepartments();
    } catch (err) {
      setModalError(err.message || "Could not save department.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (dept) => {
    if (busyId) return;
    if (
      !window.confirm(
        `Deactivate "${dept.name}" (${dept.code})? Departments currently used by active students, faculty, courses, or timetable slots cannot be deactivated.`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setBusyId(dept.id);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/departments/${encodeURIComponent(dept.code || dept.id)}`,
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
        throw new Error(data?.message || "Could not deactivate department.");
      }

      setStatusBanner({
        type: "success",
        text: data.message || `Department ${dept.name} deactivated.`,
      });
      fetchDepartments();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to deactivate department.",
      });
    } finally {
      setBusyId("");
    }
  };

  const handleReactivate = async (dept) => {
    if (busyId) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const hodFac =
      dept.hodFacultyId ||
      facultyOptions.find(
        (f) => f.name.toLowerCase() === String(dept.hod || "").toLowerCase()
      )?.facultyId ||
      facultyOptions[0]?.facultyId ||
      "";

    setBusyId(dept.id);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/departments/${encodeURIComponent(dept.code || dept.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: dept.name,
            hodFacultyId: hodFac,
            intake: Number(dept.intake || 60),
            labs: Number(dept.labs || 0),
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
        throw new Error(data?.message || "Could not reactivate department.");
      }

      setStatusBanner({
        type: "success",
        text: `Department ${dept.name} (${dept.code}) reactivated.`,
      });
      fetchDepartments();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to reactivate department.",
      });
    } finally {
      setBusyId("");
    }
  };

  const filteredDepts = deptList.filter((d) => {
    const matchesStatus = statusFilter === "All" || d.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (d.name || "").toLowerCase().includes(q) ||
      (d.code || "").toLowerCase().includes(q) ||
      (d.hod || "").toLowerCase().includes(q) ||
      (d.hodFacultyId || "").toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleDownloadDirectory = () => {
    const rowsHtml = filteredDepts
      .map(
        (d) => `
        <tr>
          <td>${escapeHtml(d.code)}</td>
          <td><strong>${escapeHtml(d.name)}</strong></td>
          <td>${escapeHtml(d.hod || "Unassigned")}${
          d.hodFacultyId ? ` (${escapeHtml(d.hodFacultyId)})` : ""
        }</td>
          <td>${escapeHtml(d.intake)} Seats</td>
          <td>${escapeHtml(d.facultyCount)}</td>
          <td>${escapeHtml(d.studentsCount)}</td>
          <td>${escapeHtml(d.coursesCount)}</td>
          <td>${escapeHtml(d.labs)}</td>
          <td>${escapeHtml(d.status)}</td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CKPCET Academic Departments Directory</title>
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
  <div class="meta">Academic Departments Directory (GTU Code: 009) · Departments: ${escapeHtml(filteredDepts.length)} · Exported: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
  <table>
    <thead>
      <tr>
        <th>Code</th>
        <th>Department Name</th>
        <th>Head of Department</th>
        <th>Intake</th>
        <th>Active Faculty</th>
        <th>Active Students</th>
        <th>Active Courses</th>
        <th>Labs</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="9">No departments found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

    downloadBlob(
      `CKPCET_Departments_Directory_${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
  };

  if (loading && deptList.length === 0) {
    return (
      <div className="adept-page">
        <div className="adept-state" role="status">
          <div className="adept-spinner" aria-hidden="true" />
          <p>Loading academic departments from PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (error && deptList.length === 0) {
    return (
      <div className="adept-page">
        <div className="adept-state adept-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load departments</h2>
          <p>{error}</p>
          <button
            type="button"
            className="adept-btn adept-btn--primary"
            onClick={fetchDepartments}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="adept-page">
      <header className="adept-header">
        <div>
          <p className="adept-kicker">Admin Portal · GTU Code 009</p>
          <h1>Academic Departments</h1>
          <p className="adept-subtitle">
            Manage engineering departments, HOD appointments by faculty ID, annual intake seats, and real headcounts.
          </p>
        </div>

        <div className="adept-header-actions">
          <button
            type="button"
            className="adept-btn adept-btn--outline"
            onClick={handleDownloadDirectory}
            disabled={filteredDepts.length === 0}
          >
            <Download size={16} />
            Download Directory
          </button>

          <button
            type="button"
            className="adept-btn adept-btn--primary"
            onClick={openAddModal}
          >
            <Plus size={16} />
            Add Department
          </button>
        </div>
      </header>

      {statusBanner.text && (
        <div
          className={`adept-banner ${
            statusBanner.type === "error" ? "adept-banner--error" : "adept-banner--success"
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
            className="adept-banner-close"
            onClick={() => setStatusBanner({ type: "", text: "" })}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <section className="adept-stats-grid" aria-label="Department summary">
        <div className="adept-stat-card">
          <span className="adept-stat-label">Total Departments</span>
          <strong className="adept-stat-value">{summary.totalDepartments}</strong>
        </div>
        <div className="adept-stat-card">
          <span className="adept-stat-label">Active Departments</span>
          <strong className="adept-stat-value adept-stat-value--green">
            {summary.activeDepartments}
          </strong>
        </div>
        <div className="adept-stat-card">
          <span className="adept-stat-label">Active Faculty (DB Count)</span>
          <strong className="adept-stat-value">{summary.totalFaculty}</strong>
        </div>
        <div className="adept-stat-card">
          <span className="adept-stat-label">Active Students (DB Count)</span>
          <strong className="adept-stat-value">{summary.totalStudents}</strong>
        </div>
      </section>

      {/* TOOLBAR */}
      <div className="adept-toolbar">
        <div className="adept-search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search department by code, name, or HOD..."
            aria-label="Search departments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="adept-filters">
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
      {filteredDepts.length === 0 ? (
        <div className="adept-state">
          <Building2 size={36} className="adept-muted-icon" />
          <h2>No departments found</h2>
          <p>
            {deptList.length === 0
              ? 'Click "Add Department" to register a department.'
              : "No departments match your current search or filter."}
          </p>
        </div>
      ) : (
        <div className="adept-table-card">
          <div className="adept-table-wrap">
            <table className="adept-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Department Name</th>
                  <th>Head of Department</th>
                  <th>Intake</th>
                  <th>Faculty / Students / Courses</th>
                  <th>Labs</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDepts.map((dept) => {
                  const isActive = dept.status !== "Inactive";
                  const isBusy = busyId === dept.id;
                  return (
                    <tr key={dept.id}>
                      <td>
                        <code className="adept-code">{dept.code}</code>
                      </td>
                      <td>
                        <strong className="adept-name">{dept.name}</strong>
                      </td>
                      <td>
                        <span>{dept.hod || "Unassigned"}</span>
                        {dept.hodFacultyId && (
                          <span className="adept-hod-id"> ({dept.hodFacultyId})</span>
                        )}
                      </td>
                      <td>
                        <span className="adept-chip">{dept.intake} Seats</span>
                      </td>
                      <td>
                        <div className="adept-counts-row">
                          <span className="adept-chip">{dept.facultyCount} Faculty</span>
                          <span className="adept-chip adept-chip--green">
                            {dept.studentsCount} Students
                          </span>
                          <span className="adept-chip adept-chip--slate">
                            {dept.coursesCount} Courses
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="adept-labs">
                          <FlaskConical size={13} aria-hidden="true" />
                          {dept.labs} Labs
                        </span>
                      </td>
                      <td>
                        <span
                          className={`adept-status-badge ${
                            isActive ? "adept-status--active" : "adept-status--inactive"
                          }`}
                        >
                          {dept.status}
                        </span>
                      </td>
                      <td>
                        <div className="adept-actions">
                          <button
                            type="button"
                            className="adept-icon-btn adept-icon-btn--edit"
                            onClick={() => openEditModal(dept)}
                            title="Edit Department"
                            aria-label={`Edit ${dept.name}`}
                            disabled={isBusy}
                          >
                            <Pencil size={15} />
                          </button>

                          {isActive ? (
                            <button
                              type="button"
                              className="adept-icon-btn adept-icon-btn--deactivate"
                              onClick={() => handleDeactivate(dept)}
                              title="Deactivate Department"
                              aria-label={`Deactivate ${dept.name}`}
                              disabled={isBusy}
                            >
                              <Ban size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="adept-icon-btn adept-icon-btn--activate"
                              onClick={() => handleReactivate(dept)}
                              title="Reactivate Department"
                              aria-label={`Reactivate ${dept.name}`}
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

      {/* ADD / EDIT DEPARTMENT MODAL */}
      {showModal && (
        <div
          className="adept-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adept-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowModal(false);
              setEditingDept(null);
            }
          }}
        >
          <div className="adept-modal">
            <div className="adept-modal-header">
              <div>
                <h2 id="adept-modal-title">
                  {editingDept ? "Edit Department" : "Add Engineering Department"}
                </h2>
                <p>
                  {editingDept
                    ? `Department Code: ${editingDept.code}`
                    : "Faculty and student counts are calculated automatically from database records."}
                </p>
              </div>
              <button
                type="button"
                className="adept-close-btn"
                onClick={() => {
                  if (!saving) {
                    setShowModal(false);
                    setEditingDept(null);
                  }
                }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDept} className="adept-modal-body">
              {modalError && (
                <div className="adept-banner adept-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="adept-field-row">
                <div className="adept-field">
                  <label htmlFor="adept-code">Department Code</label>
                  <input
                    id="adept-code"
                    type="text"
                    placeholder="e.g. IT"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    disabled={saving || Boolean(editingDept)}
                    required
                  />
                </div>

                <div className="adept-field">
                  <label htmlFor="adept-name">Department Name</label>
                  <input
                    id="adept-name"
                    type="text"
                    placeholder="e.g. Information Technology"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    disabled={saving}
                    required
                  />
                </div>
              </div>

              <div className="adept-field">
                <label htmlFor="adept-hod">Head of Department (by Faculty ID)</label>
                <select
                  id="adept-hod"
                  value={formData.hodFacultyId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      hodFacultyId: e.target.value,
                    }))
                  }
                  disabled={saving}
                  required
                >
                  {facultyOptions.length === 0 ? (
                    <option value="">No active faculty records available</option>
                  ) : (
                    facultyOptions.map((f) => (
                      <option key={f.facultyId} value={f.facultyId}>
                        {f.name} ({f.facultyId}) — {f.department}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="adept-field-row">
                <div className="adept-field">
                  <label htmlFor="adept-intake">Annual Seat Intake</label>
                  <input
                    id="adept-intake"
                    type="number"
                    min="1"
                    max="600"
                    value={formData.intake}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        intake: Number(e.target.value),
                      }))
                    }
                    disabled={saving}
                    required
                  />
                </div>

                <div className="adept-field">
                  <label htmlFor="adept-labs">Laboratories Count</label>
                  <input
                    id="adept-labs"
                    type="number"
                    min="0"
                    max="100"
                    value={formData.labs}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        labs: Number(e.target.value),
                      }))
                    }
                    disabled={saving}
                  />
                </div>
              </div>

              {editingDept && (
                <div className="adept-readonly-box">
                  <span>Database-Calculated Counts:</span>
                  <strong>
                    {editingDept.facultyCount} Faculty · {editingDept.studentsCount} Students ·{" "}
                    {editingDept.coursesCount} Courses
                  </strong>
                </div>
              )}

              <div className="adept-modal-footer">
                <button
                  type="button"
                  className="adept-btn adept-btn--outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditingDept(null);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adept-btn adept-btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingDept
                    ? "Save Changes"
                    : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDepartments;
