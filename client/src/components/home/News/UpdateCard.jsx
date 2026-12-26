import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  parseUpdateDate,
  isWithinLast7Days,
  isImportantNotice,
  normalizeCategory,
  getCategoryClass,
} from "../../../utils/updatesHelper";

function UpdateCard({ item, to, ctaText = "Read More" }) {
  const { day, monthShort, iso } = parseUpdateDate(item.date, item.publishedAt);
  const isNew = isWithinLast7Days(item.date, item.publishedAt);
  const important = isImportantNotice(item);
  const categoryLabel = normalizeCategory(item.category);
  const categoryClass = getCategoryClass(categoryLabel);

  return (
    <article
      className={`update-card ${important ? "update-card--important" : ""}`}
    >
      <time className="update-date-badge" dateTime={iso} aria-label={item.date}>
        <span className="date-day">{day}</span>
        <span className="date-month">{monthShort}</span>
      </time>

      <div className="update-card-body">
        <div className="update-card-meta">
          <span className={`update-category-tag ${categoryClass}`}>
            {categoryLabel}
          </span>
          {isNew && <span className="update-new-badge">New</span>}
        </div>

        <h4 className="update-card-title">
          <Link to={to} className="update-card-link">
            {item.title}
          </Link>
        </h4>

        <div className="update-card-footer">
          <span className="update-card-date-full">{item.date}</span>
          <span className="update-card-cta" aria-hidden="true">
            {ctaText}
            <ArrowRight size={15} />
          </span>
        </div>
      </div>
    </article>
  );
}

export default UpdateCard;
