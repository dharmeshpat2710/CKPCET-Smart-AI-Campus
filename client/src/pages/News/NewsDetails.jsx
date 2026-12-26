import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CalendarPlus,
  Share2,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import "./NewsDetails.css";
import {
  PUBLIC_API_BASE,
  FALLBACK_NEWS,
  isWithinLast7Days,
  normalizeCategory,
  getCategoryClass,
  downloadIcsEvent,
  getWhatsAppShareUrl,
} from "../../utils/updatesHelper";

function NewsDetails() {
  const { id } = useParams();
  const [article, setArticle] = useState(() => {
    const found = FALLBACK_NEWS.find((n) => String(n.id) === String(id));
    return found || null;
  });
  const [relatedNews, setRelatedNews] = useState(() =>
    FALLBACK_NEWS.filter((n) => String(n.id) !== String(id)).slice(0, 3)
  );
  const [loading, setLoading] = useState(true);
  const [calendarSaved, setCalendarSaved] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setCalendarSaved(false);

    const fallbackItem =
      FALLBACK_NEWS.find((n) => String(n.id) === String(id)) || null;
    setArticle(fallbackItem);
    setRelatedNews(
      FALLBACK_NEWS.filter((n) => String(n.id) !== String(id)).slice(0, 3)
    );

    fetch(`${PUBLIC_API_BASE}/public/news/${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data.item) return;
        setArticle(data.item);
        if (Array.isArray(data.related)) {
          setRelatedNews(data.related.slice(0, 3));
        }
      })
      .catch(() => {
        // Keep fallback article when offline
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (!article && !loading) {
    return (
      <div className="news-detail-page">
        <div className="news-detail-shell">
          <div className="news-not-found-card">
            <h2>News Not Found</h2>
            <p>The news update you are looking for is unavailable.</p>
            <Link to="/#latest-updates" className="news-back-pill">
              <ArrowLeft size={16} />
              <span>Back to Updates</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="news-detail-page">
        <div className="news-detail-shell">
          <div className="news-not-found-card">
            <p>Loading update...</p>
          </div>
        </div>
      </div>
    );
  }

  const categoryLabel = normalizeCategory(article.category);
  const categoryClass = getCategoryClass(categoryLabel);
  const isNew = isWithinLast7Days(article.date, article.publishedAt);
  const hasTopics = Array.isArray(article.topics) && article.topics.length > 0;

  const handleAddToCalendar = () => {
    downloadIcsEvent(article);
    setCalendarSaved(true);
    setTimeout(() => setCalendarSaved(false), 3000);
  };

  return (
    <div className="news-detail-page">
      <div className="news-detail-shell">
        <article className="news-detail-card">
          {/* Blue Gradient Header */}
          <header className="news-detail-hero">
            <div className="news-hero-top-row">
              <Link to="/#latest-updates" className="news-back-top-link">
                <ArrowLeft size={16} />
                <span>Back to Updates</span>
              </Link>
            </div>

            <div className="news-hero-badges">
              <span className={`detail-category-badge ${categoryClass}`}>
                {categoryLabel}
              </span>
              {isNew && <span className="detail-new-badge">New</span>}
            </div>

            <h1 className="news-detail-title">{article.title}</h1>

            <p className="news-detail-hero-date">
              <Calendar size={16} />
              <span>{article.date}</span>
            </p>
          </header>

          {/* Main Detail Content */}
          <div className="news-detail-body">
            {/* Info Box (Date, Time, Venue) */}
            <div className="news-info-grid">
              <div className="news-info-item">
                <div className="news-info-icon">
                  <Calendar size={18} />
                </div>
                <div>
                  <span className="news-info-label">Date</span>
                  <strong className="news-info-value">{article.date}</strong>
                </div>
              </div>

              {article.eventTime && (
                <div className="news-info-item">
                  <div className="news-info-icon">
                    <Clock size={18} />
                  </div>
                  <div>
                    <span className="news-info-label">Time</span>
                    <strong className="news-info-value">
                      {article.eventTime}
                    </strong>
                  </div>
                </div>
              )}

              {article.venue && (
                <div className="news-info-item">
                  <div className="news-info-icon">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <span className="news-info-label">Venue</span>
                    <strong className="news-info-value">{article.venue}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons: Add to Calendar & Share on WhatsApp */}
            <div className="news-action-bar">
              <button
                type="button"
                className="news-action-btn news-action-btn--calendar"
                onClick={handleAddToCalendar}
              >
                <CalendarPlus size={17} />
                <span>
                  {calendarSaved ? "Calendar File Downloaded" : "Add to Calendar"}
                </span>
              </button>

              <a
                href={getWhatsAppShareUrl(article)}
                target="_blank"
                rel="noopener noreferrer"
                className="news-action-btn news-action-btn--whatsapp"
              >
                <Share2 size={17} />
                <span>Share on WhatsApp</span>
              </a>
            </div>

            {/* Article Body */}
            <div className="news-article-content">{article.content}</div>

            {/* Workshop Topics Two-Column Grid */}
            {hasTopics && (
              <section className="news-topics-section" aria-labelledby="topics-heading">
                <h2 id="topics-heading" className="news-section-heading">
                  Workshop Topics
                </h2>
                <div className="news-topics-grid">
                  {article.topics.map((topic, idx) => (
                    <div className="news-topic-card" key={idx}>
                      <CheckCircle2 size={18} className="news-topic-icon" />
                      <span>{topic}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>

        {/* Related News Section (Up to 3 Items) */}
        {relatedNews.length > 0 && (
          <section className="related-news-section" aria-labelledby="related-heading">
            <div className="related-news-header">
              <h2 id="related-heading">Related News</h2>
              <Link to="/news" className="related-all-link">
                <span>View All News</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="related-news-grid">
              {relatedNews.slice(0, 3).map((rel) => {
                const relCat = normalizeCategory(rel.category);
                return (
                  <article className="related-news-card" key={rel.slug || rel.id}>
                    <div className="related-news-meta">
                      <span
                        className={`update-category-tag ${getCategoryClass(
                          relCat
                        )}`}
                      >
                        {relCat}
                      </span>
                      <span className="related-news-date">{rel.date}</span>
                    </div>
                    <h3>
                      <Link
                        to={`/news/${rel.id}`}
                        className="related-news-link"
                      >
                        {rel.title}
                      </Link>
                    </h3>
                    <span className="related-read-cue" aria-hidden="true">
                      Read More <ArrowRight size={14} />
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

export default NewsDetails;
