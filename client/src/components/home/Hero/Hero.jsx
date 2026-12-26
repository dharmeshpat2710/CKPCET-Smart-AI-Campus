import "./Hero.css";
import heroImage from "../../../assets/images/hero.jpg";
import { ArrowRight, Award, ShieldCheck, BookOpen, Users } from "lucide-react";
import { useState } from "react";
import PortalModal from "../../common/PortalModal";

function Hero() {
  const [showModal, setShowModal] = useState(false);

  const exploreCampus = () => {
    const section = document.getElementById("departments");
    if (section) {
      section.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <section
        className="hero"
        style={{
          backgroundImage: `linear-gradient(rgba(7, 21, 51, 0.82), rgba(7, 21, 51, 0.88)), url(${heroImage})`,
        }}
      >
        <div className="hero-content">
          {/* Institutional Badge */}
          <div className="hero-badge-pill">
            <Award size={15} className="text-warning" />
            <span>GTU Institute Code: 009 · AICTE Approved · Managed by NVBT</span>
          </div>

          <h1 className="hero-main-title">
            C. K. Pithawala College <br />
            <span>of Engineering & Technology</span>
          </h1>

          <p className="hero-description">
            Empowering aspiring engineers since 1998 with quality technical education, modern laboratories,
            strong industry placements, and an integrated digital portal for students, faculty, and administration.
          </p>

          <div className="hero-buttons">
            <button type="button" className="hero-btn-primary" onClick={exploreCampus}>
              <BookOpen size={18} />
              <span>Explore Departments</span>
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Quick Institutional Highlights */}
          <div className="hero-highlights-strip">
            <div className="highlight-item">
              <ShieldCheck size={18} className="text-warning" />
              <div>
                <strong>NBA & NAAC</strong>
                <span>Outcome-Based Education</span>
              </div>
            </div>

            <div className="highlight-item">
              <Users size={18} className="text-warning" />
              <div>
                <strong>3,500+ Students</strong>
                <span>8 Engineering Branches</span>
              </div>
            </div>

            <div className="highlight-item">
              <Award size={18} className="text-warning" />
              <div>
                <strong>Top GTU Rank</strong>
                <span>Excellence in Surat</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PortalModal show={showModal} close={() => setShowModal(false)} />
    </>
  );
}

export default Hero;
