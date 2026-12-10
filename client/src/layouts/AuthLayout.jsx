import "./AuthLayout.css";
import heroImage from "../assets/images/hero.jpg";
import logo from "../assets/images/logo.png";

function AuthLayout({ children }) {
  return (
    <div className="auth-layout">

      <div
        className="auth-left"
        style={{
          backgroundImage: `linear-gradient(rgba(8,22,52,.75), rgba(8,22,52,.75)), url(${heroImage})`,
        }}
      >
        <div className="overlay-content">

   <img
    src={logo}
    alt="CKPCET Logo"
    className="auth-logo"
/>

    <h1>Welcome to</h1>

    <h3>C. K. Pithawala College of Engineering & Technology</h3>

    <p>
        Empowering Future Engineers Through Innovation,
        Technology and Academic Excellence.
    </p>

</div>

      </div>

      <div className="auth-right">
        {children}
      </div>

    </div>
  );
}

export default AuthLayout;