import { useState, useEffect, useCallback, useRef, useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  Download,
  Megaphone,
  AlertCircle,
  Search,
  Building,
  Eye,
  X,
  Star,
  Printer,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadNoticeFile } from "../../utils/downloadHelper";
import "./Notices.css";

const BASE_CATEGORIES = [
  "All",
  "Examination",
  "Department",
  "Placement",
  "Fees",
  "General",
  "Bookmarked",
];

function Notices() {
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const dialogTitleId = useId();

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [bookmarkError, setBookmarkError] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotice, setSelectedNotice] = useState(null);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchNotices = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/notices`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load student notices.");
      }

      setNotices(Array.isArray(data.notices) ? data.notices : []);
    } catch (err) {
      setLoadError(err.message || "Unable to connect to campus server.");
      setNotices([]);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedNotice && !dialog.open) {
      dialog.showModal();
    } else if (!selectedNotice && dialog.open) {
      dialog.close();
    }
  }, [selectedNotice]);

  const handleToggleStar = async (e, noticeId) => {
    e.stopPropagation();
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setBookmarkError("");
    const prevSnapshot = notices;

    // Optimistic update, reverted if server fails
    setNotices((prev) =>
      prev.map((n) =>
        n.id === noticeId ? { ...n, isStarred: !n.isStarred } : n
      )
    );

    try {
      const res = await fetch(
        `${API_BASE_URL}/student/notices/${encodeURIComponent(noticeId)}/bookmark`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not update bookmark.");
      }

      setNotices((prev) =>
        prev.map((n) =>
          n.id === noticeId ? { ...n, isStarred: Boolean(data.isStarred) } : n
        )
      );
    } catch (err) {
      setNotices(prevSnapshot);
      setBookmarkError(err.message || "Failed to save bookmark.");
    }
  };

  if (loading) {
    return (
      <div className="sp-page snot-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading notices</h2>
          <p>Retrieving campus circulars and your saved bookmarks...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="sp-page snot-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not load notices</h2>
          <p>{loadError}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={fetchNotices}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const highPriorityCount = notices.filter(
    (n) => n.priority === "High"
  ).length;
  const examCount = notices.filter((n) => n.category === "Examination").length;
  const bookmarkedCount = notices.filter((n) => n.isStarred).length;
  const featuredNotice =
    notices.find((n) => n.priority === "High" || n.isUrgent) || notices[0];

  const q = searchQuery.trim().toLowerCase();
  const filteredNotices = notices.filter((notice) => {
    const matchesCategory =
      selectedCategory === "All"
        ? true
        : selectedCategory === "Bookmarked"
          ? notice.isStarred
          : String(notice.category || "").toLowerCase() ===
            selectedCategory.toLowerCase();

    const matchesSearch =
      !q ||
      String(notice.title || "").toLowerCase().includes(q) ||
      String(notice.description || "").toLowerCase().includes(q) ||
      String(notice.refNo || "").toLowerCase().includes(q) ||
      String(notice.department || "").toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="sp-page snot-page">
      <header className="sp-header snot-no-print">
        <div>
          <p className="sp-kicker">STUDENT PORTAL</p>
          <h1>Circulars &amp; Notice Bulletin</h1>
          <p className="sp-subtitle">
            Academic notices and campus announcements from CKPCET and GTU.
          </p>
        </div>

        <span className="snot-active-pill">
          <Megaphone size={15} aria-hidden="true" />
          {notices.length} Active Circulars
        </span>
      </header>

      {bookmarkError && (
        <div className="sp-alert sp-alert--error snot-no-print" role="alert">
          <AlertCircle size={18} />
          <span>{bookmarkError}</span>
        </div>
      )}

      {/* Stats Grid */}
      <section className="snot-stats-grid snot-no-print">
        <article className="sp-card snot-stat-card snot-stat-card--blue">
          <div className="snot-stat-icon">
            <Megaphone size={22} aria-hidden="true" />
          </div>
          <div>
            <h3>{notices.length}</h3>
            <p>Total Circulars</p>
          </div>
        </article>

        <article className="sp-card snot-stat-card snot-stat-card--red">
          <div className="snot-stat-icon">
            <AlertCircle size={22} aria-hidden="true" />
          </div>
          <div>
            <h3>{highPriorityCount}</h3>
            <p>High Priority</p>
          </div>
        </article>

        <article className="sp-card snot-stat-card snot-stat-card--green">
          <div className="snot-stat-icon">
            <GraduationCap size={22} aria-hidden="true" />
          </div>
          <div>
            <h3>{examCount}</h3>
            <p>Exam Notices</p>
          </div>
        </article>

        <article className="sp-card snot-stat-card snot-stat-card--amber">
          <div className="snot-stat-icon">
            <Star size={22} aria-hidden="true" />
          </div>
          <div>
            <h3>{bookmarkedCount}</h3>
            <p>Bookmarked</p>
          </div>
        </article>
      </section>

      {notices.length === 0 ? (
        <div className="sp-state">
          <Bell size={32} className="sp-state-icon--muted" />
          <h2>No notices available</h2>
          <p>There are no active student notices right now.</p>
        </div>
      ) : (
        <>
          {/* Featured Urgent Banner */}
          {featuredNotice && (
            <section className="snot-featured-banner snot-no-print">
              <div className="snot-featured-left">
                <span className="snot-urgent-badge">
                  <AlertCircle size={13} aria-hidden="true" />
                  {featuredNotice.priority === "High"
                    ? "HIGH PRIORITY"
                    : "FEATURED NOTICE"}
                </span>
                <h2>{featuredNotice.title}</h2>
                <p>{featuredNotice.description}</p>
              </div>

              <div className="snot-featured-actions">
                <button
                  type="button"
                  className="sp-btn sp-btn--light"
                  onClick={() => setSelectedNotice(featuredNotice)}
                >
                  <Eye size={16} />
                  View Circular
                </button>

                <button
                  type="button"
                  className="sp-btn sp-btn--secondary"
                  onClick={() =>
                    downloadNoticeFile(
                      featuredNotice.title,
                      featuredNotice.category,
                      featuredNotice.description,
                      featuredNotice.refNo,
                      featuredNotice.date
                    )
                  }
                >
                  <Download size={16} />
                  Download
                </button>
              </div>
            </section>
          )}

          {/* Search & Category Filter */}
          <section className="sp-card snot-toolbar snot-no-print">
            <div className="snot-search-box">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search circulars by title, ref code, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search student notices"
              />
            </div>

            <div className="snot-filter-pills">
              {BASE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`sp-btn sp-btn--sm ${
                    selectedCategory === cat
                      ? "sp-btn--primary"
                      : "sp-btn--ghost"
                  }`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat === "Bookmarked" ? "★ Bookmarked" : cat}
                </button>
              ))}
            </div>
          </section>

          {/* Notices Grid */}
          <section className="snot-grid snot-no-print">
            {filteredNotices.length > 0 ? (
              filteredNotices.map((notice) => (
                <article
                  key={notice.id}
                  className={`sp-card snot-card${
                    notice.priority === "High" ? " snot-card--high" : ""
                  }${notice.isStarred ? " snot-card--starred" : ""}`}
                >
                  <div className="snot-card-top">
                    <span className="snot-category-badge">
                      {notice.category}
                    </span>

                    <button
                      type="button"
                      className={`snot-star-btn${
                        notice.isStarred ? " snot-star-btn--active" : ""
                      }`}
                      onClick={(e) => handleToggleStar(e, notice.id)}
                      aria-label={
                        notice.isStarred ? "Remove bookmark" : "Bookmark notice"
                      }
                    >
                      <Star
                        size={18}
                        fill={notice.isStarred ? "#f59e0b" : "none"}
                      />
                    </button>
                  </div>

                  <span className="snot-ref-code">REF: {notice.refNo}</span>
                  <h3>{notice.title}</h3>
                  <p className="snot-desc">{notice.description}</p>

                  <div className="snot-card-meta">
                    <span>
                      <Building size={14} aria-hidden="true" />
                      <strong>{notice.department}</strong>
                    </span>

                    <span>
                      <CalendarDays size={14} aria-hidden="true" />
                      {notice.date}
                    </span>
                  </div>

                  <div className="snot-card-actions">
                    <button
                      type="button"
                      className="sp-btn sp-btn--primary sp-btn--sm snot-read-btn"
                      onClick={() => setSelectedNotice(notice)}
                    >
                      <Eye size={15} />
                      Read Circular
                    </button>

                    <button
                      type="button"
                      className="sp-btn sp-btn--secondary sp-btn--sm"
                      onClick={() =>
                        downloadNoticeFile(
                          notice.title,
                          notice.category,
                          notice.description,
                          notice.refNo,
                          notice.date
                        )
                      }
                    >
                      <Download size={15} />
                      Download
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="sp-state snot-empty-span">
                <Bell size={32} className="sp-state-icon--muted" />
                <h2>No notices match your filter</h2>
                <p>Try selecting another category or clearing your search.</p>
              </div>
            )}
          </section>
        </>
      )}

      {/* Circular Detail Dialog */}
      <dialog
        ref={dialogRef}
        className="snot-dialog"
        aria-labelledby={dialogTitleId}
        onCancel={(e) => {
          e.preventDefault();
          setSelectedNotice(null);
        }}
      >
        {selectedNotice && (
          <div className="snot-dialog-inner">
            <div className="snot-dialog-header snot-no-print">
              <span className="snot-category-badge">
                {selectedNotice.category} Notice
              </span>
              <button
                type="button"
                className="snot-close-btn"
                aria-label="Close notice modal"
                onClick={() => setSelectedNotice(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="snot-print-area">
              <div className="snot-letterhead">
                <p className="snot-letterhead-uni">
                  Gujarat Technological University (Code: 009)
                </p>
                <h2>
                  C.K. Pithawala College of Engineering &amp; Technology, Surat
                </h2>
                <p className="snot-letterhead-sub">
                  Dumas Road, Opposite Surat Airport, Surat – 395007, Gujarat
                </p>
              </div>

              <div className="snot-circular-meta">
                <div>
                  <strong>Ref Number:</strong> <code>{selectedNotice.refNo}</code>
                </div>
                <div>
                  <strong>Category:</strong> {selectedNotice.category}
                </div>
                <div>
                  <strong>Department:</strong> {selectedNotice.department}
                </div>
                <div>
                  <strong>Date:</strong> {selectedNotice.date}
                </div>
              </div>

              <h1 id={dialogTitleId} className="snot-circular-title">
                {selectedNotice.title}
              </h1>

              <p className="snot-circular-content">
                {selectedNotice.description}
              </p>
            </div>

            <div className="snot-dialog-actions snot-no-print">
              {selectedNotice.attachmentUrl && (
                <a
                  href={`${API_BASE_URL.replace(/\/api\/?$/, "")}${selectedNotice.attachmentUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn sp-btn--secondary"
                >
                  <Download size={15} />
                  Open PDF Attachment
                </a>
              )}
              <button
                type="button"
                className="sp-btn sp-btn--ghost"
                onClick={() => window.print()}
              >
                <Printer size={15} />
                Print
              </button>

              <button
                type="button"
                className="sp-btn sp-btn--primary"
                onClick={() =>
                  downloadNoticeFile(
                    selectedNotice.title,
                    selectedNotice.category,
                    selectedNotice.description,
                    selectedNotice.refNo,
                    selectedNotice.date
                  )
                }
              >
                <Download size={15} />
                Download
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default Notices;
