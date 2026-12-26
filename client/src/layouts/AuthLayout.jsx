import "./AuthLayout.css";
import heroImage from "../assets/images/hero.jpg";
import logo from "../assets/images/logo.png";

function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <div
        className="auth-left"
        style={{
          backgroundImage: `linear-gradient(rgba(8,22,52,.78), rgba(8,22,52,.82)), url(${heroImage})`,
        }}
      >
        <div className="overlay-content">
          <div className="auth-logo-circle">
            <img src={logo} alt="CKPCET Logo" className="auth-logo" />
          </div>

          <h1>Welcome to</h1>

          <h3>C. K. Pithawala College of Engineering &amp; Technology</h3>

          <p>
            Empowering Future Engineers Through Innovation, Technology and
            Academic Excellence.
          </p>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-mobile-header">
          <div className="auth-mobile-logo-circle">
            <img src={logo} alt="CKPCET Logo" className="auth-mobile-logo" />
          </div>
          <div className="auth-mobile-brand">
            <strong>C. K. Pithawala College</strong>
            <span>of Engineering &amp; Technology, Surat</span>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}

export default AuthLayout;
