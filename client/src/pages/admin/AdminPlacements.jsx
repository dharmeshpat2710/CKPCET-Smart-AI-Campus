import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness,
  Plus,
  Search,
  Pencil,
  Archive,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./AdminPlacements.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function AdminPlacements() {
  const navigate = useNavigate();

  const [drivesList, setDrivesList] = useState([]);
  const [summary, setSummary] = useState({
    activeCompanies: 0,
    archivedCount: 0,
    openDrives: 0,
    totalRegistrations: 0,
    highestPackageLpa: null,
    averagePackageLpa: null,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    company: "",
    role: "",
    packageLpa: "",
    eligible: "",
    driveDate: "",
    status: "Upcoming",
    registered: "0",
    isArchived: false,
  });

  // Archive modal
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState("");

  const fetchPlacements = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/placements`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch placement drives.");
      }

      setDrivesList(Array.isArray(data.placements) ? data.placements : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.message || "Failed to connect to placement server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchPlacements();
  }, [fetchPlacements]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showModal && !saving) setShowModal(false);
        if (archiveTarget && !archiving) setArchiveTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving, archiveTarget, archiving]);

  const openAddModal = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setEditingDrive(null);
    setModalError("");
    setFormData({
      company: "",
      role: "",
      packageLpa: "",
      eligible: "IT, CE (Min 6.5 CPI)",
      driveDate: todayIso,
      status: "Upcoming",
      registered: "0",
      isArchived: false,
    });
    setShowModal(true);
  };

  const openEditModal = (drive) => {
    setEditingDrive(drive);
    setModalError("");
    setFormData({
      company: drive.company || "",
      role: drive.role || "",
      packageLpa: String(drive.packageLpa ?? ""),
      eligible: drive.eligible || "",
      driveDate: drive.driveDate || "",
      status: drive.isArchived ? "Open" : drive.status || "Open",
      registered: String(drive.registered ?? 0),
      isArchived: Boolean(drive.isArchived),
    });
    setShowModal(true);
  };

  const handleSaveDrive = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const lpaNum = Number(formData.packageLpa);
    const regNum = parseInt(formData.registered, 10);

    if (!formData.company.trim() || !formData.role.trim()) {
      setModalError("Company name and job role are required.");
      return;
    }
    if (!Number.isFinite(lpaNum) || lpaNum <= 0) {
      setModalError("Package in LPA must be a positive number.");
      return;
    }
    if (!formData.driveDate) {
      setModalError("Please select a drive date.");
      return;
    }
    if (!Number.isFinite(regNum) || regNum < 0) {
      setModalError("Registered count cannot be negative.");
      return;
    }

    setSaving(true);
    setModalError("");
    try {
      const url = editingDrive
        ? `${API_BASE_URL}/admin/placements/${encodeURIComponent(editingDrive.id)}`
        : `${API_BASE_URL}/admin/placements`;

      const res = await fetch(url, {
        method: editingDrive ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          company: formData.company.trim(),
          role: formData.role.trim(),
          packageLpa: Number(lpaNum.toFixed(2)),
          eligible: formData.eligible.trim(),
          driveDate: formData.driveDate,
          status: formData.status,
          registered: regNum,
          ...(editingDrive ? { isArchived: formData.isArchived } : {}),
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to save placement drive.");
      }

      setShowModal(false);
      setEditingDrive(null);
      setStatusBanner({ type: "success", text: data.message });
      await fetchPlacements();
    } catch (err) {
      setModalError(err.message || "Error saving placement drive.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setArchiving(true);
    setArchiveError("");
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/placements/${encodeURIComponent(archiveTarget.id)}/archive`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to archive placement drive.");
      }

      setArchiveTarget(null);
      setStatusBanner({ type: "success", text: data.message });
      await fetchPlacements();
    } catch (err) {
      setArchiveError(err.message || "Failed to archive placement drive.");
    } finally {
      setArchiving(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredDrives = drivesList.filter((d) => {
    const matchesStatus =
      statusFilter === "All"
        ? true
        : statusFilter === "Active"
        ? !d.isArchived
        : statusFilter === "Archived"
        ? d.isArchived
        : !d.isArchived && d.status === statusFilter;
    const matchesSearch =
      !q ||
      String(d.company || "").toLowerCase().includes(q) ||
      String(d.role || "").toLowerCase().includes(q) ||
      String(d.eligible || "").toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const badgeStatusClass = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "open") return "aplc-badge--open";
    if (s === "upcoming") return "aplc-badge--upcoming";
    if (s === "archived") return "aplc-badge--archived";
    return "aplc-badge--closed";
  };

  return (
    <div className="aplc-page">
      <div className="aplc-header">
        <div>
          <p className="aplc-kicker">TRAINING &amp; PLACEMENT CELL</p>
          <h1>Placement Drives Management</h1>
          <p className="aplc-subtitle">
            Manage corporate recruitment schedules, numeric CTC offers (LPA), and student registrations
          </p>
        </div>
        <div className="aplc-header-actions">
          <button
            type="button"
            className="aplc-btn aplc-btn--primary"
            onClick={openAddModal}
          >
            <Plus size={16} />
            <span>Add Company Drive</span>
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`aplc-banner aplc-banner--${statusBanner.type || "success"}`}>
          {statusBanner.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="aplc-banner-close"
            aria-label="Close message"
            onClick={() => setStatusBanner({ type: "", text: "" })}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="aplc-stats-grid">
        <div className="aplc-stat-card">
          <span className="aplc-stat-label">Active Companies</span>
          <strong className="aplc-stat-value">{summary.activeCompanies}</strong>
          <span className="aplc-stat-sub">
            {summary.openDrives} open · {summary.archivedCount} archived
          </span>
        </div>
        <div className="aplc-stat-card">
          <span className="aplc-stat-label">Student Registrations</span>
          <strong className="aplc-stat-value aplc-stat-value--blue">
            {summary.totalRegistrations}
          </strong>
          <span className="aplc-stat-sub">Across active recruitment drives</span>
        </div>
        <div className="aplc-stat-card">
          <span className="aplc-stat-label">Highest Package</span>
          <strong className="aplc-stat-value aplc-stat-value--green">
            {summary.highestPackageLpa !== null ? `${summary.highestPackageLpa} LPA` : "No data"}
          </strong>
          <span className="aplc-stat-sub">Calculated from active drives</span>
        </div>
        <div className="aplc-stat-card">
          <span className="aplc-stat-label">Average Package</span>
          <strong className="aplc-stat-value">
            {summary.averagePackageLpa !== null ? `${summary.averagePackageLpa} LPA` : "No data"}
          </strong>
          <span className="aplc-stat-sub">Mean CTC across active drives</span>
        </div>
      </div>

      <div className="aplc-toolbar">
        <div className="aplc-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search company, job role, or eligible branches..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="aplc-filters">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="Active">All Active Drives</option>
            <option value="Open">Open for Registration</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Closed">Closed</option>
            <option value="Archived">Archived Only</option>
            <option value="All">All Records</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="aplc-state">
          <div className="aplc-spinner" />
          <p>Loading placement drives...</p>
        </div>
      ) : error ? (
        <div className="aplc-state aplc-state--error">
          <AlertCircle size={32} />
          <h2>Could not load placement drives</h2>
          <p>{error}</p>
          <button type="button" className="aplc-btn aplc-btn--primary" onClick={fetchPlacements}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredDrives.length === 0 ? (
        <div className="aplc-state">
          <BriefcaseBusiness size={34} className="aplc-muted-icon" />
          <h2>No placement drives found</h2>
          <p>Add a corporate drive or adjust your search and status filters.</p>
        </div>
      ) : (
        <div className="aplc-table-card">
          <div className="aplc-table-wrap">
            <table className="aplc-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Job Role</th>
                  <th>Package (LPA)</th>
                  <th>Eligibility</th>
                  <th>Drive Date</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDrives.map((item) => (
                  <tr
                    key={item.id}
                    className={item.isArchived ? "aplc-row--archived" : ""}
                  >
                    <td>
                      <strong className="aplc-company">{item.company}</strong>
                    </td>
                    <td>{item.role}</td>
                    <td>
                      <span className="aplc-chip aplc-chip--green">
                        {item.packageLpa} LPA
                      </span>
                    </td>
                    <td>{item.eligible}</td>
                    <td>{item.date || item.driveDate}</td>
                    <td>{item.registered}</td>
                    <td>
                      <span className={`aplc-badge ${badgeStatusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="aplc-actions">
                        <button
                          type="button"
                          className="aplc-icon-btn aplc-icon-btn--edit"
                          title="Edit Drive"
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil size={15} />
                        </button>
                        {!item.isArchived && (
                          <button
                            type="button"
                            className="aplc-icon-btn aplc-icon-btn--archive"
                            title="Archive Drive"
                            onClick={() => {
                              setArchiveTarget(item);
                              setArchiveError("");
                            }}
                          >
                            <Archive size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT DRIVE MODAL */}
      {showModal && (
        <div
          className="aplc-modal-overlay"
          onClick={() => {
            if (!saving) setShowModal(false);
          }}
        >
          <div className="aplc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="aplc-modal-header">
              <div>
                <h2>{editingDrive ? "Edit Placement Drive" : "Register Placement Drive"}</h2>
                <p>Enter numeric package (LPA) and select drive date using the date picker.</p>
              </div>
              <button
                type="button"
                className="aplc-close-btn"
                onClick={() => {
                  if (!saving) setShowModal(false);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form className="aplc-modal-body" onSubmit={handleSaveDrive}>
              {modalError && (
                <div className="aplc-banner aplc-banner--error">
                  <AlertCircle size={17} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="aplc-field-row">
                <div className="aplc-field">
                  <label htmlFor="aplc-company">Company Name *</label>
                  <input
                    id="aplc-company"
                    type="text"
                    placeholder="e.g., Tata Consultancy Services"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    required
                  />
                </div>
                <div className="aplc-field">
                  <label htmlFor="aplc-package">Package (LPA) *</label>
                  <input
                    id="aplc-package"
                    type="number"
                    min="0.1"
                    step="0.1"
                    placeholder="e.g., 7.2"
                    value={formData.packageLpa}
                    onChange={(e) => setFormData({ ...formData, packageLpa: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="aplc-field">
                <label htmlFor="aplc-role">Job Role / Designation *</label>
                <input
                  id="aplc-role"
                  type="text"
                  placeholder="e.g., Graduate Engineer Trainee"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  required
                />
              </div>

              <div className="aplc-field-row">
                <div className="aplc-field">
                  <label htmlFor="aplc-eligible">Branch &amp; CPI Eligibility *</label>
                  <input
                    id="aplc-eligible"
                    type="text"
                    placeholder="e.g., IT, CE (Min 6.5 CPI)"
                    value={formData.eligible}
                    onChange={(e) => setFormData({ ...formData, eligible: e.target.value })}
                    required
                  />
                </div>
                <div className="aplc-field">
                  <label htmlFor="aplc-date">Drive Date *</label>
                  <input
                    id="aplc-date"
                    type="date"
                    value={formData.driveDate}
                    onChange={(e) => setFormData({ ...formData, driveDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="aplc-field-row">
                <div className="aplc-field">
                  <label htmlFor="aplc-status">Drive Status</label>
                  <select
                    id="aplc-status"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="Open">Open</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
                <div className="aplc-field">
                  <label htmlFor="aplc-registered">Registered Students</label>
                  <input
                    id="aplc-registered"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.registered}
                    onChange={(e) => setFormData({ ...formData, registered: e.target.value })}
                    required
                  />
                </div>
              </div>

              {editingDrive && editingDrive.isArchived && (
                <label className="aplc-checkbox-row">
                  <input
                    type="checkbox"
                    checked={!formData.isArchived}
                    onChange={(e) =>
                      setFormData({ ...formData, isArchived: !e.target.checked })
                    }
                  />
                  <span>Restore this drive back to Active Drives</span>
                </label>
              )}

              <div className="aplc-modal-footer">
                <button
                  type="button"
                  className="aplc-btn aplc-btn--outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="aplc-btn aplc-btn--primary" disabled={saving}>
                  {saving ? "Saving..." : editingDrive ? "Save Changes" : "Publish Drive"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRMATION MODAL */}
      {archiveTarget && (
        <div
          className="aplc-modal-overlay"
          onClick={() => {
            if (!archiving) setArchiveTarget(null);
          }}
        >
          <div className="aplc-modal aplc-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="aplc-modal-header">
              <div>
                <h2>Archive Placement Drive</h2>
                <p>{archiveTarget.company}</p>
              </div>
              <button
                type="button"
                className="aplc-close-btn"
                onClick={() => {
                  if (!archiving) setArchiveTarget(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="aplc-modal-body">
              {archiveError && (
                <div className="aplc-banner aplc-banner--error">
                  <AlertCircle size={17} />
                  <span>{archiveError}</span>
                </div>
              )}
              <p className="aplc-confirm-copy">
                Archiving removes this drive from active placement metrics while preserving historical
                registration and package data in the database.
              </p>
              <div className="aplc-modal-footer">
                <button
                  type="button"
                  className="aplc-btn aplc-btn--outline"
                  onClick={() => setArchiveTarget(null)}
                  disabled={archiving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="aplc-btn aplc-btn--amber"
                  onClick={handleConfirmArchive}
                  disabled={archiving}
                >
                  {archiving ? "Archiving..." : "Confirm Archive"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPlacements;
