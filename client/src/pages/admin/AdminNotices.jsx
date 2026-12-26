import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Megaphone,
  Plus,
  Search,
  Pencil,
  Archive,
  X,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Paperclip,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./AdminNotices.css";

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");
const AUDIENCE_OPTIONS = ["All", "Students", "Faculty", "Final Year"];
const CATEGORY_OPTIONS = [
  "General",
  "Examination",
  "Academic",
  "Department",
  "Placement",
  "Fees",
  "Library",
  "Events",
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

function AdminNotices() {
  const navigate = useNavigate();

  const [noticeList, setNoticeList] = useState([]);
  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("All");
  const [archiveFilter, setArchiveFilter] = useState("Active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });

  // Publish / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [pdfFile, setPdfFile] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    audience: "Students",
    category: "General",
    priority: "Medium",
    isArchived: false,
  });

  // Archive confirmation modal
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState("");

  const fetchNotices = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/notices`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch notices.");
      }

      setNoticeList(Array.isArray(data.notices) ? data.notices : []);
    } catch (err) {
      setError(err.message || "Failed to connect to notice server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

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

  const openPublishModal = () => {
    setEditingNotice(null);
    setModalError("");
    setPdfFile(null);
    setFormData({
      title: "",
      message: "",
      audience: "Students",
      category: "General",
      priority: "Medium",
      isArchived: false,
    });
    setShowModal(true);
  };

  const openEditModal = (notice) => {
    setEditingNotice(notice);
    setModalError("");
    setPdfFile(null);
    setFormData({
      title: notice.title || "",
      message: notice.message || notice.description || "",
      audience: AUDIENCE_OPTIONS.includes(notice.audience) ? notice.audience : "All",
      category: notice.category || "General",
      priority: notice.priority || "Medium",
      isArchived: Boolean(notice.isArchived),
    });
    setShowModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setPdfFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setModalError("Only PDF (.pdf) attachments are allowed.");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setModalError("PDF attachment must be 10 MB or smaller.");
      e.target.value = "";
      return;
    }
    setModalError("");
    setPdfFile(file);
  };

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.title.trim()) {
      setModalError("Notice title is required.");
      return;
    }
    if (!formData.message.trim()) {
      setModalError("Notice message/description is required.");
      return;
    }

    setSaving(true);
    setModalError("");
    try {
      const payload = new FormData();
      payload.append("title", formData.title.trim());
      payload.append("message", formData.message.trim());
      payload.append("description", formData.message.trim());
      payload.append("audience", formData.audience);
      payload.append("category", formData.category);
      payload.append("priority", formData.priority);
      if (editingNotice) {
        payload.append("isArchived", String(Boolean(formData.isArchived)));
      }
      if (pdfFile) {
        payload.append("attachment", pdfFile);
      }

      const url = editingNotice
        ? `${API_BASE_URL}/notices/${encodeURIComponent(editingNotice.id)}`
        : `${API_BASE_URL}/notices`;

      const res = await fetch(url, {
        method: editingNotice ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to publish or update notice.");
      }

      setShowModal(false);
      setEditingNotice(null);
      setPdfFile(null);
      setStatusBanner({ type: "success", text: data.message });
      await fetchNotices();
    } catch (err) {
      setModalError(err.message || "Error saving circular.");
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
        `${API_BASE_URL}/notices/${encodeURIComponent(archiveTarget.id)}/archive`,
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
        throw new Error(data.message || "Unable to archive circular.");
      }

      setArchiveTarget(null);
      setStatusBanner({ type: "success", text: data.message });
      await fetchNotices();
    } catch (err) {
      setArchiveError(err.message || "Failed to archive notice.");
    } finally {
      setArchiving(false);
    }
  };

  const activeNotices = noticeList.filter((n) => !n.isArchived);
  const archivedCount = noticeList.length - activeNotices.length;
  const highPriorityCount = activeNotices.filter((n) => n.priority === "High").length;
  const withPdfCount = activeNotices.filter((n) => Boolean(n.attachmentUrl)).length;

  const q = search.trim().toLowerCase();
  const filteredNotices = noticeList.filter((n) => {
    const matchesArchive =
      archiveFilter === "All"
        ? true
        : archiveFilter === "Archived"
        ? n.isArchived
        : !n.isArchived;
    const matchesAudience =
      audienceFilter === "FilterAll" || n.audience === audienceFilter;
    const matchesSearch =
      !q ||
      String(n.title || "").toLowerCase().includes(q) ||
      String(n.message || n.description || "").toLowerCase().includes(q) ||
      String(n.category || "").toLowerCase().includes(q) ||
      String(n.id || "").toLowerCase().includes(q);
    return matchesArchive && matchesAudience && matchesSearch;
  });

  const badgePriorityClass = (p) => {
    const v = String(p || "medium").toLowerCase();
    if (v === "high") return "antc-badge--high";
    if (v === "low") return "antc-badge--low";
    return "antc-badge--medium";
  };

  return (
    <div className="antc-page">
      <div className="antc-header">
        <div>
          <p className="antc-kicker">CIRCULARS &amp; ANNOUNCEMENTS</p>
          <h1>Campus Circulars &amp; Notices</h1>
          <p className="antc-subtitle">
            Targeted notices with optional PDF attachments for Students, Faculty, Final Year, or All
          </p>
        </div>
        <div className="antc-header-actions">
          <button
            type="button"
            className="antc-btn antc-btn--primary"
            onClick={openPublishModal}
          >
            <Plus size={16} />
            <span>Publish Notice</span>
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`antc-banner antc-banner--${statusBanner.type || "success"}`}>
          {statusBanner.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="antc-banner-close"
            aria-label="Close message"
            onClick={() => setStatusBanner({ type: "", text: "" })}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="antc-stats-grid">
        <div className="antc-stat-card">
          <span className="antc-stat-label">Active Circulars</span>
          <strong className="antc-stat-value">{activeNotices.length}</strong>
          <span className="antc-stat-sub">Live across target portals</span>
        </div>
        <div className="antc-stat-card">
          <span className="antc-stat-label">High Priority</span>
          <strong className="antc-stat-value antc-stat-value--red">{highPriorityCount}</strong>
          <span className="antc-stat-sub">Urgent notices active</span>
        </div>
        <div className="antc-stat-card">
          <span className="antc-stat-label">PDF Attachments</span>
          <strong className="antc-stat-value antc-stat-value--blue">{withPdfCount}</strong>
          <span className="antc-stat-sub">Downloadable official PDFs</span>
        </div>
        <div className="antc-stat-card">
          <span className="antc-stat-label">Archived Circulars</span>
          <strong className="antc-stat-value">{archivedCount}</strong>
          <span className="antc-stat-sub">Preserved record history</span>
        </div>
      </div>

      <div className="antc-toolbar">
        <div className="antc-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search circular by title, message, category, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="antc-filters">
          <select
            value={audienceFilter === "All" ? "FilterAll" : audienceFilter}
            onChange={(e) =>
              setAudienceFilter(e.target.value === "FilterAll" ? "FilterAll" : e.target.value)
            }
          >
            <option value="FilterAll">All Audiences</option>
            {AUDIENCE_OPTIONS.map((aud) => (
              <option key={aud} value={aud}>{aud}</option>
            ))}
          </select>
          <select value={archiveFilter} onChange={(e) => setArchiveFilter(e.target.value)}>
            <option value="Active">Active Only</option>
            <option value="Archived">Archived Only</option>
            <option value="All">All Records</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="antc-state">
          <div className="antc-spinner" />
          <p>Loading official notices...</p>
        </div>
      ) : error ? (
        <div className="antc-state antc-state--error">
          <AlertCircle size={32} />
          <h2>Could not load notices</h2>
          <p>{error}</p>
          <button type="button" className="antc-btn antc-btn--primary" onClick={fetchNotices}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="antc-state">
          <Megaphone size={34} className="antc-muted-icon" />
          <h2>No notices match your filter</h2>
          <p>Publish a notice or adjust your audience and archive filters.</p>
        </div>
      ) : (
        <div className="antc-table-card">
          <div className="antc-table-wrap">
            <table className="antc-table">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Title &amp; Message</th>
                  <th>Audience</th>
                  <th>Category</th>
                  <th>Attachment</th>
                  <th>Priority / State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredNotices.map((notice) => (
                  <tr
                    key={notice.id}
                    className={notice.isArchived ? "antc-row--archived" : ""}
                  >
                    <td>
                      <div className="antc-code">{notice.id}</div>
                      <div className="antc-sub">{notice.date}</div>
                    </td>
                    <td>
                      <div className="antc-title">{notice.title}</div>
                      <div className="antc-desc-preview">
                        {notice.message || notice.description}
                      </div>
                    </td>
                    <td>
                      <span className="antc-chip">{notice.audience}</span>
                    </td>
                    <td>
                      <span className="antc-chip antc-chip--blue">{notice.category}</span>
                    </td>
                    <td>
                      {notice.attachmentUrl ? (
                        <a
                          href={`${API_ORIGIN}${notice.attachmentUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="antc-pdf-link"
                        >
                          <FileText size={14} />
                          <span>{notice.attachmentName || "PDF"}</span>
                        </a>
                      ) : (
                        <span className="antc-sub">No PDF</span>
                      )}
                    </td>
                    <td>
                      <div className="antc-status-col">
                        <span className={`antc-badge ${badgePriorityClass(notice.priority)}`}>
                          {notice.priority}
                        </span>
                        {notice.isArchived && (
                          <span className="antc-badge antc-badge--archived">Archived</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="antc-actions">
                        <button
                          type="button"
                          className="antc-icon-btn antc-icon-btn--edit"
                          title="Edit Notice"
                          onClick={() => openEditModal(notice)}
                        >
                          <Pencil size={15} />
                        </button>
                        {!notice.isArchived && (
                          <button
                            type="button"
                            className="antc-icon-btn antc-icon-btn--archive"
                            title="Archive Notice"
                            onClick={() => {
                              setArchiveTarget(notice);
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

      {/* PUBLISH / EDIT NOTICE MODAL */}
      {showModal && (
        <div
          className="antc-modal-overlay"
          onClick={() => {
            if (!saving) setShowModal(false);
          }}
        >
          <div className="antc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="antc-modal-header">
              <div>
                <h2>{editingNotice ? "Edit Circular" : "Publish Official Notice"}</h2>
                <p>Targeted strictly by Audience (Students, Faculty, All, or Final Year).</p>
              </div>
              <button
                type="button"
                className="antc-close-btn"
                onClick={() => {
                  if (!saving) setShowModal(false);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form className="antc-modal-body" onSubmit={handleSaveNotice}>
              {modalError && (
                <div className="antc-banner antc-banner--error">
                  <AlertCircle size={17} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="antc-field">
                <label htmlFor="antc-title">Notice Title *</label>
                <input
                  id="antc-title"
                  type="text"
                  placeholder="e.g., GTU Mid-Semester Practical Exam Schedule"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="antc-field">
                <label htmlFor="antc-message">Circular Message / Details *</label>
                <textarea
                  id="antc-message"
                  rows={4}
                  placeholder="Write complete instructions, dates, and guidelines for this notice..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                />
              </div>

              <div className="antc-field-row">
                <div className="antc-field">
                  <label htmlFor="antc-audience">Target Audience *</label>
                  <select
                    id="antc-audience"
                    value={formData.audience}
                    onChange={(e) => setFormData({ ...formData, audience: e.target.value })}
                  >
                    {AUDIENCE_OPTIONS.map((aud) => (
                      <option key={aud} value={aud}>{aud}</option>
                    ))}
                  </select>
                </div>

                <div className="antc-field">
                  <label htmlFor="antc-category">Category *</label>
                  <select
                    id="antc-category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="antc-field-row">
                <div className="antc-field">
                  <label htmlFor="antc-priority">Priority Level</label>
                  <select
                    id="antc-priority"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="antc-field">
                  <label htmlFor="antc-pdf">
                    <Paperclip size={13} /> Optional PDF Attachment (Max 10 MB)
                  </label>
                  <input
                    id="antc-pdf"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                  />
                  {editingNotice?.attachmentName && !pdfFile && (
                    <span className="antc-sub">
                      Current file: {editingNotice.attachmentName}
                    </span>
                  )}
                </div>
              </div>

              {editingNotice && editingNotice.isArchived && (
                <label className="antc-checkbox-row">
                  <input
                    type="checkbox"
                    checked={!formData.isArchived}
                    onChange={(e) =>
                      setFormData({ ...formData, isArchived: !e.target.checked })
                    }
                  />
                  <span>Restore this notice from Archived back to Active</span>
                </label>
              )}

              <div className="antc-modal-footer">
                <button
                  type="button"
                  className="antc-btn antc-btn--outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="antc-btn antc-btn--primary" disabled={saving}>
                  {saving ? "Saving..." : editingNotice ? "Save Changes" : "Publish Circular"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRMATION MODAL */}
      {archiveTarget && (
        <div
          className="antc-modal-overlay"
          onClick={() => {
            if (!archiving) setArchiveTarget(null);
          }}
        >
          <div className="antc-modal antc-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="antc-modal-header">
              <div>
                <h2>Archive Notice</h2>
                <p>{archiveTarget.title}</p>
              </div>
              <button
                type="button"
                className="antc-close-btn"
                onClick={() => {
                  if (!archiving) setArchiveTarget(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="antc-modal-body">
              {archiveError && (
                <div className="antc-banner antc-banner--error">
                  <AlertCircle size={17} />
                  <span>{archiveError}</span>
                </div>
              )}
              <p className="antc-confirm-copy">
                Notices are archived instead of permanently deleted. Archiving removes this notice
                from Student and Faculty feeds while retaining the record in Archive History.
              </p>
              <div className="antc-modal-footer">
                <button
                  type="button"
                  className="antc-btn antc-btn--outline"
                  onClick={() => setArchiveTarget(null)}
                  disabled={archiving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="antc-btn antc-btn--amber"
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

export default AdminNotices;
