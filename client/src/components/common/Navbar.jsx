import "./Navbar.css";
import {
  Bell,
  Search,
  CircleUserRound,
  Menu,
  LogOut,
  User,
  Settings as SettingsIcon,
  Sparkles,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import searchItems from "../../data/searchData";

function Navbar({ userName, onToggleSidebar, role = "student" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAIPage = location.pathname === `/${role}/ai` || location.pathname.endsWith("/ai");
  const [query, setQuery] = useState("");
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const menuRef = useRef(null);

  const notificationsList = [
    { id: 1, title: "GTU Exam Schedule Released", time: "10m ago", read: false },
    { id: 2, title: "ADBMS Assignment due tomorrow", time: "2h ago", read: false },
    { id: 3, title: "AI Workshop registration confirmed", time: "1d ago", read: true },
  ];

  const filteredItems = searchItems.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    item.keywords.some((key) => key.toLowerCase().includes(query.toLowerCase()))
  );

  const handleSelect = (path) => {
    navigate(path);
    setQuery("");
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    navigate("/login");
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowUserMenu(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="navbar" ref={menuRef}>
      <div className="navbar-left">
        {onToggleSidebar && (
          <button
            type="button"
            className="mobile-hamburger-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle Navigation Menu"
          >
            <Menu size={24} />
          </button>
        )}

        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder={`Search ${role} portal...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && filteredItems.length > 0) {
                handleSelect(filteredItems[0].path);
              }
            }}
          />

          {query && (
            <div className="search-dropdown">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <div
                    key={item.path}
                    className="search-item"
                    onClick={() => handleSelect(item.path)}
                  >
                    {item.title}
                  </div>
                ))
              ) : (
                <div className="search-item text-muted">No Results Found</div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="navbar-right">
        {/* Ask AI quick pill - hidden when already inside the AI Assistant module */}
        {!isAIPage && (
          <Link to={`/${role}/ai`} className="nav-ai-pill">
            <Sparkles size={16} />
            <span>Ask Smart AI</span>
          </Link>
        )}

        {/* Notifications Dropdown */}
        <div className="nav-dropdown-wrapper">
          <button
            type="button"
            className="nav-icon-btn"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
          >
            <Bell size={20} className="notification" />
            <span className="notif-badge">2</span>
          </button>

          {showNotifications && (
            <div className="notif-dropdown-menu">
              <div className="dropdown-header">
                <h6>Notifications</h6>
                <span className="badge bg-primary">New</span>
              </div>
              <div className="notif-list">
                {notificationsList.map((n) => (
                  <div key={n.id} className={`notif-item ${!n.read ? "unread" : ""}`}>
                    <p className="notif-title">{n.title}</p>
                    <span className="notif-time">{n.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile dropdown */}
        <div className="nav-dropdown-wrapper">
          <div
            className="user"
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
          >
            <CircleUserRound size={36} />
            <div className="user-info-text">
              <span className="user-name">{userName}</span>
              <span className="user-role-tag">{role.toUpperCase()}</span>
            </div>
          </div>

          {showUserMenu && (
            <div className="user-dropdown-menu">
              <Link
                to={`/${role}/profile`}
                className="user-menu-item"
                onClick={() => setShowUserMenu(false)}
              >
                <User size={16} /> Profile
              </Link>
              <Link
                to={`/${role}/settings`}
                className="user-menu-item"
                onClick={() => setShowUserMenu(false)}
              >
                <SettingsIcon size={16} /> Settings
              </Link>
              <hr className="dropdown-divider my-1" />
              <button
                type="button"
                className="user-menu-item text-danger border-0 bg-transparent w-100 text-start"
                onClick={handleLogout}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;