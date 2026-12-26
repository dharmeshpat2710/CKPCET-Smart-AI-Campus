import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  Calendar,
  AlertTriangle,
  FileText,
  Download,
  Eye,
  X,
  CheckCircle2,
  Bookmark,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./FacultyNotices.css";

const NOTICE_CATEGORIES = [
  "All Notices",
  "Examination",
  "Academics",
  "Administration",
  "Events",
];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function downloadNoticeReportHtml(notice) {
  const safeRef = String(notice.refNo || notice.id || "notice").replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );
  const generatedAt = new Date().toLocaleString("en-IN");
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(notice.title)} — CKPCET Notice Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 36px; line-height: 1.6; }
    .box { max-width: 760px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 28px; }
    .kicker { font-size: 12px; font-weight: 700; color: #0b3c7a; text-transform: uppercase; letter-spacing: 0.08em; }
    h1 { color: #0f2b5c; margin: 6px 0 12px; font-size: 22px; }
    .meta { display: flex; flex-wrap: wrap; gap: 16px; background: #f8fafc; padding: 12px 14px; border-radius: 8px; font-size: 13px; color: #475569; margin-bottom: 18px; }
    .body { font-size: 15px; color: #1e293b; white-space: pre-wrap; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="box">
    <div class="kicker">CKPCET Faculty Circular Report</div>
    <h1>${escapeHtml(notice.title)}</h1>
    <div class="meta">
      <span><strong>Reference:</strong> ${escapeHtml(notice.refNo || "—")}</span>
      <span><strong>Date:</strong> ${escapeHtml(notice.date || "—")}</span>
      <span><strong>Category:</strong> ${escapeHtml(notice.category || "General")}</span>
      <span><strong>Department:</strong> ${escapeHtml(notice.department || "All Departments")}</span>
      <span><strong>Priority:</strong> ${escapeHtml(notice.priority || (notice.isUrgent ? "High" : "Normal"))}</span>
    </div>
    <div class="body">${escapeHtml(notice.description || "")}</div>
    <div class="footer">Exported from CKPCET Faculty Portal on ${escapeHtml(generatedAt)}</div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `CKPCET_Notice_${safeRef || "Report"}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function FacultyNotices() {
  const navigate = useNavigate();

  const [noticesList, setNoticesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Notices");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotice, setSelectedNotice] = useState(null);

  const fetchFacultyNotices = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    const role = localStorage.getItem("userRole");
    if (!token || (role && role !== "faculty")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/faculty/notices`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to load faculty notices.");
      }

      setNoticesList(Array.isArray(data.notices) ? data.notices : []);
    } catch (err) {
      setError(err.message || "Failed to fetch faculty circulars.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchFacultyNotices();
  }, [fetchFacultyNotices]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && selectedNotice) {
        setSelectedNotice(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNotice]);

  // Real metrics strictly derived from backend data
  const totalCount = noticesList.length;
  const highPriorityCount = noticesList.filter(
    (n) => String(n.priority || "").toLowerCase() === "high" || Boolean(n.isUrgent)
  ).length;
  const examCount = noticesList.filter(
    (n) => String(n.category || "").toLowerCase() === "examination"
  ).length;
  const urgentCount = noticesList.filter((n) => Boolean(n.isUrgent)).length;

  // Show banner strictly only when an actually urgent notice exists
  const urgentNotice = noticesList.find((n) => Boolean(n.isUrgent)) || null;

  const filteredNotices = noticesList.filter((notice) => {
    const matchesCategory =
      activeCategory === "All Notices" || notice.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (notice.title || "").toLowerCase().includes(q) ||
      (notice.refNo || "").toLowerCase().includes(q) ||
      (notice.department || "").toLowerCase().includes(q) ||
      (notice.description || "").toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  if (loading) {
    return (
      <div className="fntc-page">
        <div className="fntc-state" role="status">
          <div className="fntc-spinner" aria-hidden="true" />
          <p>Loading faculty notices &amp; circulars...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fntc-page">
        <div className="fntc-state fntc-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load notices</h2>
          <p>{error}</p>
          <button
            type="button"
            className="fntc-btn fntc-btn--primary"
            onClick={fetchFacultyNotices}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fntc-page">
      {/* HEADER */}
      <header className="fntc-header">
        <div>
          <p className="fntc-kicker">Official Communications</p>
          <h1>Faculty Notices &amp; Circulars</h1>
          <p className="fntc-subtitle">
            Circulars, academic schedules, examination guidelines, and administrative updates.
          </p>
        </div>
        <div className="fntc-auth-pill">
          <CheckCircle2 size={15} aria-hidden="true" />
          Authenticated Faculty Feed
        </div>
      </header>

      {/* STATS GRID */}
      <section className="fntc-stats-grid" aria-label="Notice counts">
        <div className="fntc-stat-card">
          <div className="fntc-stat-icon fntc-stat-icon--blue">
            <Bell size={20} />
          </div>
          <div>
            <h3>{totalCount}</h3>
            <p>Total Circulars</p>
          </div>
        </div>
        <div className="fntc-stat-card">
          <div className="fntc-stat-icon fntc-stat-icon--amber">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3>{highPriorityCount}</h3>
            <p>High Priority</p>
          </div>
        </div>
        <div className="fntc-stat-card">
          <div className="fntc-stat-icon fntc-stat-icon--green">
            <FileText size={20} />
          </div>
          <div>
            <h3>{examCount}</h3>
            <p>Exam Notices</p>
          </div>
        </div>
        <div className="fntc-stat-card">
          <div className="fntc-stat-icon fntc-stat-icon--red">
            <Bookmark size={20} />
          </div>
          <div>
            <h3>{urgentCount}</h3>
            <p>Urgent Notices</p>
          </div>
        </div>
      </section>

      {/* URGENT BANNER (ONLY IF AN URGENT NOTICE EXISTS) */}
      {urgentNotice && (
        <section className="fntc-urgent-banner" aria-label="Urgent notice">
          <div className="fntc-urgent-left">
            <span className="fntc-urgent-pill">Urgent Directive</span>
            <h2>{urgentNotice.title}</h2>
            <p>{urgentNotice.description}</p>
            <span className="fntc-urgent-ref">
              {urgentNotice.refNo ? `Ref: ${urgentNotice.refNo} · ` : ""}
              Issued on {urgentNotice.date}
            </span>
          </div>
          <div className="fntc-urgent-actions">
            <button
              type="button"
              className="fntc-btn fntc-btn--white"
              onClick={() => setSelectedNotice(urgentNotice)}
            >
              <Eye size={15} />
              View Details
            </button>
            <button
              type="button"
              className="fntc-btn fntc-btn--dark"
              onClick={() => downloadNoticeReportHtml(urgentNotice)}
            >
              <Download size={15} />
              Download Report
            </button>
          </div>
        </section>
      )}

      {/* TOOLBAR */}
      <div className="fntc-toolbar">
        <div className="fntc-tabs" role="tablist" aria-label="Notice categories">
          {NOTICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`fntc-tab ${activeCategory === cat ? "fntc-tab--active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="fntc-search-box">
          <Search size={16} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by title, ref no, or department..."
            aria-label="Search faculty notices"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* NOTICES FEED */}
      {filteredNotices.length === 0 ? (
        <div className="fntc-state">
          <Bell size={36} className="fntc-muted-icon" />
          <h2>
            {noticesList.length === 0
              ? "No faculty notices published yet"
              : "No circulars match your filter"}
          </h2>
          <p>
            {noticesList.length === 0
              ? "Official circulars issued for faculty members will appear here once published."
              : "Try clearing your search or selecting another category."}
          </p>
        </div>
      ) : (
        <div className="fntc-list">
          {filteredNotices.map((notice) => {
            const isHigh =
              String(notice.priority || "").toLowerCase() === "high" ||
              Boolean(notice.isUrgent);
            return (
              <article className="fntc-card" key={notice.id}>
                <div className="fntc-card-body">
                  <div className="fntc-meta-top">
                    {notice.refNo && (
                      <span className="fntc-ref">{notice.refNo}</span>
                    )}
                    <span className="fntc-cat">{notice.category || "General"}</span>
                    <span className="fntc-dept">
                      {notice.department || "All Departments"}
                    </span>
                    {isHigh && (
                      <span className="fntc-priority-badge">
                        {notice.isUrgent ? "Urgent" : "High Priority"}
                      </span>
                    )}
                  </div>

                  <h3>{notice.title}</h3>
                  <p className="fntc-desc">{notice.description}</p>

                  <div className="fntc-date-row">
                    <Calendar size={14} aria-hidden="true" />
                    <span>Issued: {notice.date}</span>
                  </div>
                </div>

                <div className="fntc-card-actions">
                  <button
                    type="button"
                    className="fntc-btn fntc-btn--secondary"
                    onClick={() => setSelectedNotice(notice)}
                  >
                    <Eye size={15} />
                    View Details
                  </button>
                  <button
                    type="button"
                    className="fntc-btn fntc-btn--primary"
                    onClick={() => downloadNoticeReportHtml(notice)}
                  >
                    <Download size={15} />
                    Download Report
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* DETAIL MODAL */}
      {selectedNotice && (
        <div
          className="fntc-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fntc-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedNotice(null);
            }
          }}
        >
          <div className="fntc-modal">
            <div className="fntc-modal-header">
              <div>
                <p className="fntc-modal-ref">
                  {selectedNotice.refNo || selectedNotice.category || "Official Notice"}
                </p>
                <h2 id="fntc-modal-title">{selectedNotice.title}</h2>
              </div>
              <button
                type="button"
                className="fntc-close-btn"
                onClick={() => setSelectedNotice(null)}
                aria-label="Close notice details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="fntc-modal-body">
              <div className="fntc-modal-meta">
                <span>
                  <strong>Date:</strong> {selectedNotice.date}
                </span>
                <span>
                  <strong>Category:</strong> {selectedNotice.category || "General"}
                </span>
                <span>
                  <strong>Target:</strong> {selectedNotice.department || "All Departments"}
                </span>
                <span>
                  <strong>Priority:</strong>{" "}
                  {selectedNotice.priority || (selectedNotice.isUrgent ? "High" : "Normal")}
                </span>
              </div>

              <p className="fntc-modal-desc">{selectedNotice.description}</p>
            </div>

            <div className="fntc-modal-footer">
              {selectedNotice.attachmentUrl && (
                <a
                  href={`${API_BASE_URL.replace(/\/api\/?$/, "")}${selectedNotice.attachmentUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fntc-btn fntc-btn--secondary"
                >
                  <FileText size={15} />
                  Open PDF Attachment
                </a>
              )}
              <button
                type="button"
                className="fntc-btn fntc-btn--secondary"
                onClick={() => setSelectedNotice(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="fntc-btn fntc-btn--primary"
                onClick={() => downloadNoticeReportHtml(selectedNotice)}
              >
                <Download size={15} />
                Download Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyNotices;
