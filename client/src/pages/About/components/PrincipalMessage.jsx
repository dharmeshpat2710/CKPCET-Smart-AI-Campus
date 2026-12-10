import { Quote } from "lucide-react";

import principalImage from "../../../assets/about/principal.jpg";

function PrincipalMessage() {
  return (
    <section className="principal-section">
      <div className="container">
        <div className="principal-card">
          <div className="principal-image-column">
            <img
              src={principalImage}
              alt="Principal of CKPCET"
              className="principal-image"
            />
          </div>

          <div className="principal-content">
            <Quote size={42} className="quote-icon" />

            <p className="about-eyebrow">MESSAGE FROM THE PRINCIPAL</p>

            <h2 className="about-heading">
              Education is the foundation of meaningful innovation.
            </h2>

            <p>
              At CKPCET, students are encouraged to strengthen their
              fundamentals, think critically, work collaboratively, and use
              technology responsibly. Our academic environment aims to support
              both professional competence and personal growth.
            </p>

            <p>
              Through experienced faculty, practical learning, industry
              interaction, and co-curricular opportunities, the institute
              strives to prepare students for a fast-changing engineering
              world.
            </p>

            <div className="principal-signature">
              <strong>Dr. Chaitanya K. Desai</strong>
              <span>Principal, CKPCET</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PrincipalMessage;