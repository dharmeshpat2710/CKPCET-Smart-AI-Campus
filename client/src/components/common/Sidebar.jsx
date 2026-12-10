import { NavLink } from "react-router-dom";
import "./Sidebar.css";
import { GraduationCap, X, Sparkles } from "lucide-react";

function Sidebar({ title, menu, isOpen, onClose }) {
  return (
    <aside
      className={`sidebar ${isOpen ? "open sidebar-mobile-open" : ""}`}
      aria-label="Campus Navigation"
    >
      <div className="sidebar-logo">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <GraduationCap size={22} />
          </div>
          <div className="sidebar-brand-text">
            <h2>{title}</h2>
            <span>Smart AI Campus</span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {menu.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <Icon size={19} />
              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-footer-card">
          <div className="d-flex align-items-center gap-2 mb-1">
            <Sparkles size={13} className="text-warning flex-shrink-0" />
            <span className="sidebar-footer-title">GTU Code: 009</span>
          </div>
          <p className="sidebar-footer-sub">Surat, Gujarat · B.E. / M.E.</p>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;