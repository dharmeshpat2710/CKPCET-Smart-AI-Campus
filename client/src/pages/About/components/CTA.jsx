import { ArrowRight, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

function CTA() {
  return (
    <section className="about-cta">
      <div className="container">
        <div className="about-cta-content">
          <div>
            <div className="cta-icon">
              <GraduationCap size={30} />
            </div>

            <p className="about-eyebrow">BEGIN YOUR JOURNEY</p>

            <h2>Build your engineering future with CKPCET.</h2>

            <p>
              Explore programmes, campus opportunities, and admissions
              information through the CKPCET digital campus portal.
            </p>
          </div>

          <div className="about-cta-actions">
            <Link to="/admissions" className="cta-primary-button">
              Explore Admissions <ArrowRight size={18} />
            </Link>

            <Link to="/contact" className="cta-outline-button">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CTA;