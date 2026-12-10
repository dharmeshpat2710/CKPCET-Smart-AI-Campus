import "./navbar.css";
import { useState } from "react";
import { NavLink } from "react-router-dom";
import logo from "../../assets/images/logo.png";
import { Sparkles, Menu, X, Image as ImageIcon } from "lucide-react";

function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <nav className="navbar navbar-expand-lg public-site-navbar sticky-top">
      <div className="container-fluid px-lg-5">
        {/* BRAND IDENTITY: Logo + Official College Title */}
        <NavLink className="navbar-brand d-flex align-items-center gap-2 gap-sm-3" to="/" onClick={closeMobileMenu}>
          <img
            src={logo}
            alt="CKPCET Logo"
            className="navbar-brand-logo"
          />
          <div className="brand-text-block">
            <span className="brand-main-name">C. K. PITHAWALA</span>
            <span className="brand-sub-name">College of Engineering & Technology, Surat</span>
            <span className="brand-gtu-tag d-none d-sm-inline-block">GTU Code: 009 · AICTE Approved</span>
          </div>
        </NavLink>

        {/* MOBILE TOGGLER */}
        <button
          className="navbar-toggler border-0 shadow-none p-1 text-dark"
          type="button"
          onClick={toggleMobileMenu}
          aria-expanded={isMobileMenuOpen}
          aria-label="Toggle navigation"
        >
          {isMobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>

        {/* MENU LINKS + LOGIN CTA */}
        <div className={`collapse navbar-collapse ${isMobileMenuOpen ? "show mobile-open" : ""}`} id="publicNavMenu">
          <ul className="navbar-nav mx-auto align-items-lg-center gap-lg-1 my-3 my-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end onClick={closeMobileMenu}>
                Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/about" onClick={closeMobileMenu}>
                About
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/departments" onClick={closeMobileMenu}>
                Departments
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/admissions" onClick={closeMobileMenu}>
                Admissions
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/placements" onClick={closeMobileMenu}>
                Placements
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/gallery" onClick={closeMobileMenu}>
                Gallery
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/contact" onClick={closeMobileMenu}>
                Contact
              </NavLink>
            </li>
          </ul>

          <div className="d-flex align-items-center gap-2 public-login-wrapper">
            <NavLink
              className="btn public-login-btn rounded-pill px-4 py-2 fw-bold d-inline-flex align-items-center justify-content-center gap-2 shadow-sm w-100 w-lg-auto"
              to="/login"
              onClick={closeMobileMenu}
            >
              <Sparkles size={16} className="sparkle-icon" />
              <span>Smart Portal Login</span>
            </NavLink>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

