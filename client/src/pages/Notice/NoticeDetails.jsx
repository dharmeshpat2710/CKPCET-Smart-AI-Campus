import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  FileText,
  Building2,
  Share2,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import "./NoticeDetails.css";
import {
  PUBLIC_API_BASE,
  FALLBACK_NOTICES,
  isWithinLast7Days,
  isImportantNotice,
  normalizeCategory,
  getCategoryClass,
  getWhatsAppShareUrl,
} from "../../utils/updatesHelper";

function NoticeDetails() {
  const { id } = useParams();
  const [notice, setNotice] = useState(() => {
    return FALLBACK_NOTICES.find((n) => String(n.id) === String(id)) || null;
  });
  const [relatedNotices, setRelatedNotices] = useState(() =>
    FALLBACK_NOTICES.filter((n) => String(n.id) !== String(id)).slice(0, 3)
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const fallbackItem =
      FALLBACK_NOTICES.find((n) => String(n.id) === String(id)) || null;
    setNotice(fallbackItem);
    setRelatedNotices(
      FALLBACK_NOTICES.filter((n) => String(n.id) !== String(id)).slice(0, 3)
    );

    fetch(`${PUBLIC_API_BASE}/public/notices/${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data.item) return;
        setNotice(data.item);
        if (Array.isArray(data.related)) {
          setRelatedNotices(data.related.slice(0, 3));
        }
      })
      .catch(() => {
        // Keep fallback notice when offline
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (!notice && !loading) {
    return (
      <div className="notice-page">
        <div className="notice-shell">
          <div className="notice-not-found">
            <h2>Notice Not Found</h2>
            <p>The circular you requested is unavailable.</p>
            <Link to="/#latest-updates" className="back-btn">
              ← Back to Updates
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!notice) {
    return (
      <div className="notice-page">
        <div className="notice-shell">
          <div className="notice-not-found">
            <p>Loading circular...</p>
          </div>
        </div>
      </div>
    );
  }

  const categoryLabel = normalizeCategory(notice.category);
  const categoryClass = getCategoryClass(categoryLabel);
  const isNew = isWithinLast7Days(notice.date, notice.publishedAt);
  const important = isImportantNotice(notice);

  return (
    <div className="notice-page">
      <div className="notice-shell">
        <article
          className={`notice-detail-card ${
            important ? "notice-detail-card--important" : ""
          }`}
        >
          <header className="notice-detail-hero">
            <div className="notice-hero-top">
              <Link to="/#latest-updates" className="notice-back-top-link">
                <ArrowLeft size={16} />
                <span>Back to Updates</span>
              </Link>
            </div>

            <div className="notice-hero-badges">
              <span className={`detail-category-badge ${categoryClass}`}>
                {categoryLabel}
              </span>
              {important && (
                <span className="notice-important-badge">
                  <AlertCircle size={13} />
                  <span>Important Notice</span>
                </span>
              )}
              {isNew && <span className="detail-new-badge">New</span>}
            </div>

            <h1 className="notice-detail-title">{notice.title}</h1>

            <p className="notice-hero-date">
              <Calendar size={16} />
              <span>{notice.date}</span>
            </p>
          </header>

          <div className="notice-detail-body">
            <div className="notice-info-grid">
              <div className="notice-info-item">
                <div className="notice-info-icon">
                  <Calendar size={18} />
                </div>
                <div>
                  <span className="notice-info-label">Date</span>
                  <strong className="notice-info-value">{notice.date}</strong>
                </div>
              </div>

              {notice.number && (
                <div className="notice-info-item">
                  <div className="notice-info-icon">
                    <FileText size={18} />
                  </div>
                  <div>
                    <span className="notice-info-label">Notice No.</span>
                    <strong className="notice-info-value">{notice.number}</strong>
                  </div>
                </div>
              )}

              {notice.department && (
                <div className="notice-info-item">
                  <div className="notice-info-icon">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <span className="notice-info-label">Department</span>
                    <strong className="notice-info-value">
                      {notice.department}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="notice-action-bar">
              <a
                href={getWhatsAppShareUrl(notice)}
                target="_blank"
                rel="noopener noreferrer"
                className="notice-whatsapp-btn"
              >
                <Share2 size={17} />
                <span>Share on WhatsApp</span>
              </a>
            </div>

            <div className="notice-content">{notice.content}</div>
          </div>
        </article>

        {relatedNotices.length > 0 && (
          <section className="related-notices-section">
            <div className="related-notices-header">
              <h2>Other Notices</h2>
              <Link to="/notices" className="related-all-link">
                <span>View All Notices</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="related-notices-grid">
              {relatedNotices.slice(0, 3).map((rel) => {
                const relCat = normalizeCategory(rel.category);
                return (
                  <article
                    className={`related-notice-card ${
                      isImportantNotice(rel) ? "related-notice-card--important" : ""
                    }`}
                    key={rel.slug || rel.id}
                  >
                    <div className="related-notice-meta">
                      <span
                        className={`update-category-tag ${getCategoryClass(
                          relCat
                        )}`}
                      >
                        {relCat}
                      </span>
                      <span className="related-notice-date">{rel.date}</span>
                    </div>
                    <h3>
                      <Link
                        to={`/notice/${rel.id}`}
                        className="related-notice-link"
                      >
                        {rel.title}
                      </Link>
                    </h3>
                    <span className="related-read-cue" aria-hidden="true">
                      View Notice <ArrowRight size={14} />
                    </span>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default NoticeDetails;
