import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import heroImage from "../../../assets/about/hero.jpg";
import logo from "../../../assets/about/logo.png";

function Hero() {
  return (
    <section
      className="about-hero"
      style={{
        backgroundImage: `linear-gradient(120deg, rgba(5, 25, 62, 0.9), rgba(11, 60, 122, 0.7)), url(${heroImage})`,
      }}
    >
      <div className="container about-hero-content">
        <img src={logo} alt="CKPCET logo" className="about-hero-logo" />

        <p className="about-hero-kicker">ESTABLISHED IN 1998</p>

        <h1>About CKPCET</h1>

        <p className="about-hero-description">
          C. K. Pithawala College of Engineering & Technology — nurturing
          capable, responsible, and industry-ready engineers.
        </p>

        <nav className="about-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={16} />
          <span>About</span>
        </nav>
      </div>
    </section>
  );
}

export default Hero;