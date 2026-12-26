import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Newspaper, Bell, Search } from "lucide-react";
import UpdateCard from "../../components/home/News/UpdateCard";
import "../../components/home/News/News.css";
import "./UpdatesListPage.css";
import {
  PUBLIC_API_BASE,
  FALLBACK_NEWS,
  FALLBACK_NOTICES,
  normalizeCategory,
} from "../../utils/updatesHelper";

const CONFIG = {
  news: {
    title: "All Campus News",
    subtitle:
      "Workshops, hackathons, admissions, and academic announcements at CKPCET.",
    endpoint: "news",
    responseKey: "news",
    detailBase: "/news",
    ctaText: "Read More",
    categories: ["All", "Workshop", "Hackathon", "Admission"],
    fallback: FALLBACK_NEWS,
    switchLabel: "View Student Notices",
    switchTo: "/notices",
    Icon: Newspaper,
  },
  notice: {
    title: "Student Notice Board",
    subtitle:
      "Official circulars, fee notifications, GTU examination timetables, and library updates.",
    endpoint: "notices",
    responseKey: "notices",
    detailBase: "/notice",
    ctaText: "View Notice",
    categories: ["All", "Fees", "Exam", "Library"],
    fallback: FALLBACK_NOTICES,
    switchLabel: "View Campus News",
    switchTo: "/news",
    Icon: Bell,
  },
};

function UpdatesListPage({ type = "news" }) {
  const cfg = CONFIG[type] || CONFIG.news;
  const Icon = cfg.Icon;

  const [items, setItems] = useState(cfg.fallback);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    setItems(cfg.fallback);
    setSelectedCategory("All");
    setSearchQuery("");

    fetch(`${PUBLIC_API_BASE}/public/${cfg.endpoint}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        const list = data[cfg.responseKey];
        if (Array.isArray(list) && list.length > 0) {
          setItems(list);
        }
      })
      .catch(() => {
        // Fallback already set
      });

    return () => {
      active = false;
    };
  }, [type]);

  const filteredItems = items.filter((item) => {
    const matchesCat =
      selectedCategory === "All" ||
      normalizeCategory(item.category).toLowerCase() ===
        selectedCategory.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.content && item.content.toLowerCase().includes(q)) ||
      (item.department && item.department.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="updates-list-page">
      <header className="updates-list-hero">
        <div className="container">
          <div className="updates-list-hero-top">
            <Link to="/#latest-updates" className="updates-back-link">
              <ArrowLeft size={16} />
              <span>Back to Updates</span>
            </Link>

            <Link to={cfg.switchTo} className="updates-switch-link">
              {cfg.switchLabel}
            </Link>
          </div>

          <div className="updates-list-heading">
            <div className="updates-list-icon">
              <Icon size={26} />
            </div>
            <div>
              <h1>{cfg.title}</h1>
              <p>{cfg.subtitle}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container updates-list-main">
        <div className="updates-toolbar">
          <div className="updates-filter-pills" role="group" aria-label="Filter by category">
            {cfg.categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`updates-filter-btn ${
                  selectedCategory === cat ? "active" : ""
                }`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="updates-search-box">
            <Search size={17} className="updates-search-icon" />
            <input
              type="search"
              placeholder={`Search ${type === "news" ? "news" : "notices"}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={`Search ${type}`}
            />
          </div>
        </div>

        {filteredItems.length > 0 ? (
          <div className="updates-page-grid">
            {filteredItems.map((item) => (
              <UpdateCard
                key={item.slug || item.id}
                item={item}
                to={`${cfg.detailBase}/${item.id}`}
                ctaText={cfg.ctaText}
              />
            ))}
          </div>
        ) : (
          <div className="updates-empty-state">
            <p>No matching updates found.</p>
            <button
              type="button"
              className="updates-reset-btn"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default UpdatesListPage;
