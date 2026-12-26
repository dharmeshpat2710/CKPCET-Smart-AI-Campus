import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Newspaper, Bell, ArrowRight } from "lucide-react";
import "./News.css";
import UpdateCard from "./UpdateCard";
import {
  PUBLIC_API_BASE,
  FALLBACK_NEWS,
  FALLBACK_NOTICES,
} from "../../../utils/updatesHelper";

function News() {
  const [newsList, setNewsList] = useState(FALLBACK_NEWS);
  const [noticesList, setNoticesList] = useState(FALLBACK_NOTICES);

  useEffect(() => {
    let active = true;

    fetch(`${PUBLIC_API_BASE}/public/updates`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        if (Array.isArray(data.news) && data.news.length > 0) {
          setNewsList(data.news);
        }
        if (Array.isArray(data.notices) && data.notices.length > 0) {
          setNoticesList(data.notices);
        }
      })
      .catch(() => {
        // Keep fallback institutional updates if API is unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="news-section" id="latest-updates">
      <div className="container">
        <div className="news-section-header">
          <h2 className="section-title">Latest Updates</h2>
          <p className="news-section-subtitle">
            Stay informed with campus events, university circulars, and academic announcements.
          </p>
        </div>

        <div className="news-grid">
          {/* Latest News Column */}
          <div className="news-column">
            <div className="news-column-header">
              <h3>
                <Newspaper size={22} className="news-col-icon news-col-icon--blue" />
                <span>Latest News</span>
              </h3>
            </div>

            <div className="updates-list">
              {newsList.slice(0, 3).map((item) => (
                <UpdateCard
                  key={item.slug || item.id}
                  item={item}
                  to={`/news/${item.id}`}
                  ctaText="Read More"
                />
              ))}
            </div>

            <div className="news-column-actions">
              <Link to="/news" className="view-all-btn view-all-btn--primary">
                <span>View All News</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* Student Notice Board Column */}
          <div className="news-column">
            <div className="news-column-header">
              <h3>
                <Bell size={22} className="news-col-icon news-col-icon--amber" />
                <span>Student Notice Board</span>
              </h3>
            </div>

            <div className="updates-list">
              {noticesList.slice(0, 3).map((item) => (
                <UpdateCard
                  key={item.slug || item.id}
                  item={item}
                  to={`/notice/${item.id}`}
                  ctaText="View Notice"
                />
              ))}
            </div>

            <div className="news-column-actions">
              <Link to="/notices" className="view-all-btn view-all-btn--outline">
                <span>View All Notices</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default News;
