import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Pencil,
  UserX,
  UserCheck,
  X,
  Mail,
  Phone,
  BookOpen,
  Download,
  GraduationCap,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./Faculty.css";

const DESIGNATION_OPTIONS = [
  "Professor",
  "Head of Department & Professor",
  "Associate Professor",
  "Assistant Professor",
  "Visiting Faculty",
];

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

function Faculty() {
  const navigate = useNavigate();

  const [facultyList, setFacultyList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    departmentsCount: 0,
  });

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    department: "",
    designation: DESIGNATION_OPTIONS[3],
    email: "",
    phone: "",
    subjects: "",
    status: "Active",
  });

  const fetchFaculty = useCallback(async () => {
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
      const res = await fetch(`${API_BASE_URL}/admin/faculty`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load faculty directory.");
      }

      setFacultyList(Array.isArray(data.faculty) ? data.faculty : []);
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setSummary(
        data.summary || {
          total: 0,
          active: 0,
          inactive: 0,
          departmentsCount: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Failed to connect to campus server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showModal && !saving) {
        setShowModal(false);
        setEditingFaculty(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving]);

  const activeDepartments = departments.filter((d) => d.status !== "Inactive");

  const openAddModal = () => {
    setEditingFaculty(null);
    setModalError("");
    setFormData({
      name: "",
      department: activeDepartments[0]?.name || departments[0]?.name || "",
      designation: DESIGNATION_OPTIONS[3],
      email: "",
      phone: "",
      subjects: "",
      status: "Active",
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingFaculty(item);
    setModalError("");
    setFormData({
      name: item.name || "",
      department:
        item.department ||
        activeDepartments[0]?.name ||
        departments[0]?.name ||
        "",
      designation: item.designation || DESIGNATION_OPTIONS[3],
      email: item.email || "",
      phone: item.phone || "",
      subjects: item.subjects || "",
      status: item.status || "Active",
    });
    setShowModal(true);
  };

  const handleSaveFaculty = async (e) => {
    e.preventDefault();
    if (saving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.name.trim() || !formData.email.trim() || !formData.department) {
      setModalError("Please fill in Faculty Name, Department, and Official Email.");
      return;
    }

    setSaving(true);
    setModalError("");
    setStatusBanner({ type: "", text: "" });

    try {
      const url = editingFaculty
        ? `${API_BASE_URL}/admin/faculty/${encodeURIComponent(editingFaculty.id)}`
        : `${API_BASE_URL}/admin/faculty`;

      const res = await fetch(url, {
        method: editingFaculty ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          department: formData.department,
          designation: formData.designation,
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          subjects: formData.subjects.trim(),
          status: formData.status,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not save faculty record.");
      }

      setShowModal(false);
      setEditingFaculty(null);
      setStatusBanner({
        type: "success",
        text: data.message || "Faculty record saved successfully.",
      });
      fetchFaculty();
    } catch (err) {
      setModalError(err.message || "Failed to save faculty details.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (item) => {
    if (busyId) return;
    if (
      !window.confirm(
        `Deactivate faculty "${item.name}" (${item.id})? Historical course, attendance, and timetable records will be preserved.`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setBusyId(item.id);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/faculty/${encodeURIComponent(item.id)}`,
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
        throw new Error(data?.message || "Could not deactivate faculty member.");
      }

      setStatusBanner({
        type: "success",
        text: data.message || `Faculty ${item.name} deactivated.`,
      });
      fetchFaculty();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to deactivate faculty member.",
      });
    } finally {
      setBusyId("");
    }
  };

  const handleReactivate = async (item) => {
    if (busyId) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setBusyId(item.id);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/faculty/${encodeURIComponent(item.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: item.name,
            department: item.department,
            designation: item.designation,
            email: item.email,
            phone: item.phone || "",
            subjects: item.subjects || "",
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
        throw new Error(data?.message || "Could not reactivate faculty member.");
      }

      setStatusBanner({
        type: "success",
        text: `Faculty ${item.name} (${item.id}) reactivated.`,
      });
      fetchFaculty();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to reactivate faculty member.",
      });
    } finally {
      setBusyId("");
    }
  };

  const filteredFaculty = facultyList.filter((f) => {
    const matchesDept = deptFilter === "All" || f.department === deptFilter;
    const matchesStatus = statusFilter === "All" || f.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (f.name || "").toLowerCase().includes(q) ||
      (f.id || "").toLowerCase().includes(q) ||
      (f.department || "").toLowerCase().includes(q) ||
      (f.email || "").toLowerCase().includes(q) ||
      (f.subjects || "").toLowerCase().includes(q);
    return matchesDept && matchesStatus && matchesSearch;
  });

  const handleDownloadDirectory = () => {
    const rowsHtml = filteredFaculty
      .map(
        (f) => `
        <tr>
          <td>${escapeHtml(f.id)}</td>
          <td><strong>${escapeHtml(f.name)}</strong><br/>${escapeHtml(f.designation)}</td>
          <td>${escapeHtml(f.department)}</td>
          <td>${escapeHtml(f.subjects || "—")}</td>
          <td>${escapeHtml(f.email)}${f.phone ? `<br/>${escapeHtml(f.phone)}` : ""}</td>
          <td>${escapeHtml(f.status)}</td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CKPCET Faculty Directory</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 30px; line-height: 1.5; }
    h1 { color: #0b3c7a; margin: 0 0 4px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 9px 10px; text-align: left; font-size: 13px; vertical-align: top; }
    th { background: #0b3c7a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>C. K. Pithawala College of Engineering &amp; Technology</h1>
  <div class="meta">Faculty Directory (GTU Code: 009) · Department: ${escapeHtml(deptFilter)} · Records: ${escapeHtml(filteredFaculty.length)} · Exported: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
  <table>
    <thead>
      <tr>
        <th>Faculty ID</th>
        <th>Name &amp; Designation</th>
        <th>Department</th>
        <th>Specialization / Subjects</th>
        <th>Contact</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="6">No faculty records found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

    downloadBlob(
      `CKPCET_Faculty_Directory_${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
  };

  if (loading && facultyList.length === 0) {
    return (
      <div className="afac-page">
        <div className="afac-state" role="status">
          <div className="afac-spinner" aria-hidden="true" />
          <p>Loading faculty directory from PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (error && facultyList.length === 0) {
    return (
      <div className="afac-page">
        <div className="afac-state afac-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load faculty directory</h2>
          <p>{error}</p>
          <button
            type="button"
            className="afac-btn afac-btn--primary"
            onClick={fetchFaculty}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="afac-page">
      <header className="afac-header">
        <div>
          <p className="afac-kicker">Admin Portal · GTU Code 009</p>
          <h1>Faculty Management Directory</h1>
          <p className="afac-subtitle">
            Manage faculty appointments, department placements, teaching loads, and onboarding OTP setup.
          </p>
        </div>

        <div className="afac-header-actions">
          <button
            type="button"
            className="afac-btn afac-btn--outline"
            onClick={handleDownloadDirectory}
            disabled={filteredFaculty.length === 0}
          >
            <Download size={16} />
            Download Directory
          </button>

          <button
            type="button"
            className="afac-btn afac-btn--primary"
            onClick={openAddModal}
          >
            <Plus size={16} />
            Add Faculty Member
          </button>
        </div>
      </header>

      {statusBanner.text && (
        <div
          className={`afac-banner ${
            statusBanner.type === "error" ? "afac-banner--error" : "afac-banner--success"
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
            className="afac-banner-close"
            onClick={() => setStatusBanner({ type: "", text: "" })}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <section className="afac-stats-grid" aria-label="Faculty summary">
        <div className="afac-stat-card">
          <span className="afac-stat-label">Total Faculty</span>
          <strong className="afac-stat-value">{summary.total}</strong>
        </div>
        <div className="afac-stat-card">
          <span className="afac-stat-label">Active Staff</span>
          <strong className="afac-stat-value afac-stat-value--green">
            {summary.active}
          </strong>
        </div>
        <div className="afac-stat-card">
          <span className="afac-stat-label">Inactive / On Leave</span>
          <strong className="afac-stat-value afac-stat-value--amber">
            {summary.inactive}
          </strong>
        </div>
        <div className="afac-stat-card">
          <span className="afac-stat-label">Active Departments</span>
          <strong className="afac-stat-value">{summary.departmentsCount}</strong>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="afac-toolbar">
        <div className="afac-search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by name, faculty ID, department, email, or subject..."
            aria-label="Search faculty"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="afac-filters">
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
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* TABLE */}
      {filteredFaculty.length === 0 ? (
        <div className="afac-state">
          <GraduationCap size={36} className="afac-muted-icon" />
          <h2>No faculty members found</h2>
          <p>
            {facultyList.length === 0
              ? 'Click "Add Faculty Member" to appoint faculty staff.'
              : "No faculty records match your current search or filter."}
          </p>
        </div>
      ) : (
        <div className="afac-table-card">
          <div className="afac-table-wrap">
            <table className="afac-table">
              <thead>
                <tr>
                  <th>Faculty ID</th>
                  <th>Name &amp; Designation</th>
                  <th>Department</th>
                  <th>Specialization</th>
                  <th>Contact Info</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFaculty.map((item) => {
                  const isActive = item.status === "Active";
                  const isInactive = item.status === "Inactive";
                  const isBusy = busyId === item.id;
                  return (
                    <tr key={item.id}>
                      <td>
                        <code className="afac-code">{item.id}</code>
                      </td>
                      <td>
                        <strong className="afac-name">{item.name}</strong>
                        <div className="afac-sub">{item.designation}</div>
                      </td>
                      <td>{item.department}</td>
                      <td>
                        {item.subjects ? (
                          <span className="afac-chip">
                            <BookOpen size={12} aria-hidden="true" />
                            {item.subjects}
                          </span>
                        ) : (
                          <span className="afac-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div className="afac-contact-line">
                          <Mail size={12} aria-hidden="true" />
                          <span>{item.email || "—"}</span>
                        </div>
                        {item.phone && (
                          <div className="afac-contact-line">
                            <Phone size={12} aria-hidden="true" />
                            <span>{item.phone}</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`afac-status-badge ${
                            isActive
                              ? "afac-status--active"
                              : isInactive
                              ? "afac-status--inactive"
                              : "afac-status--leave"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div className="afac-actions">
                          <button
                            type="button"
                            className="afac-icon-btn afac-icon-btn--edit"
                            onClick={() => openEditModal(item)}
                            title="Edit Faculty"
                            aria-label={`Edit ${item.name}`}
                            disabled={isBusy}
                          >
                            <Pencil size={15} />
                          </button>

                          {isInactive ? (
                            <button
                              type="button"
                              className="afac-icon-btn afac-icon-btn--activate"
                              onClick={() => handleReactivate(item)}
                              title="Reactivate Faculty"
                              aria-label={`Reactivate ${item.name}`}
                              disabled={isBusy}
                            >
                              <UserCheck size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="afac-icon-btn afac-icon-btn--deactivate"
                              onClick={() => handleDeactivate(item)}
                              title="Deactivate Faculty"
                              aria-label={`Deactivate ${item.name}`}
                              disabled={isBusy}
                            >
                              <UserX size={15} />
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

      {/* ADD / EDIT FACULTY MODAL */}
      {showModal && (
        <div
          className="afac-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="afac-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowModal(false);
              setEditingFaculty(null);
            }
          }}
        >
          <div className="afac-modal">
            <div className="afac-modal-header">
              <div>
                <h2 id="afac-modal-title">
                  {editingFaculty ? "Edit Faculty Record" : "Appoint New Faculty"}
                </h2>
                <p>
                  {editingFaculty
                    ? `Server Faculty ID: ${editingFaculty.id}`
                    : "Faculty ID is generated on the server; password setup uses email OTP."}
                </p>
              </div>
              <button
                type="button"
                className="afac-close-btn"
                onClick={() => {
                  if (!saving) {
                    setShowModal(false);
                    setEditingFaculty(null);
                  }
                }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveFaculty} className="afac-modal-body">
              {modalError && (
                <div className="afac-banner afac-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{modalError}</span>
                </div>
              )}

              {!editingFaculty && (
                <div className="afac-info-note">
                  A unique Faculty ID will be assigned automatically and an email OTP will be sent so the faculty member sets their own password via Forgot Password.
                </div>
              )}

              <div className="afac-field-row">
                <div className="afac-field">
                  <label htmlFor="afac-name">Faculty Full Name</label>
                  <input
                    id="afac-name"
                    type="text"
                    placeholder="e.g. Prof. Meera Shah"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    disabled={saving}
                    required
                  />
                </div>

                <div className="afac-field">
                  <label htmlFor="afac-desig">Designation</label>
                  <select
                    id="afac-desig"
                    value={formData.designation}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        designation: e.target.value,
                      }))
                    }
                    disabled={saving}
                  >
                    {DESIGNATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="afac-field-row">
                <div className="afac-field">
                  <label htmlFor="afac-dept">Department</label>
                  <select
                    id="afac-dept"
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

                <div className="afac-field">
                  <label htmlFor="afac-status">Status</label>
                  <select
                    id="afac-status"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    disabled={saving}
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="afac-field-row">
                <div className="afac-field">
                  <label htmlFor="afac-email">Official Email</label>
                  <input
                    id="afac-email"
                    type="email"
                    placeholder="faculty@ckpcet.ac.in"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    disabled={saving}
                    required
                  />
                </div>

                <div className="afac-field">
                  <label htmlFor="afac-phone">Phone Number (Optional)</label>
                  <input
                    id="afac-phone"
                    type="tel"
                    placeholder="Enter phone number"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="afac-field">
                <label htmlFor="afac-subjects">Specialization / Subjects</label>
                <input
                  id="afac-subjects"
                  type="text"
                  placeholder="e.g. Cloud Computing, Distributed Systems"
                  value={formData.subjects}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, subjects: e.target.value }))
                  }
                  disabled={saving}
                />
              </div>

              <div className="afac-modal-footer">
                <button
                  type="button"
                  className="afac-btn afac-btn--outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditingFaculty(null);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="afac-btn afac-btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingFaculty
                    ? "Save Changes"
                    : "Appoint Faculty"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Faculty;
