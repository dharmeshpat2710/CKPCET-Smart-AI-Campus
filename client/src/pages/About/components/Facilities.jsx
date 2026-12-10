import { ArrowUpRight } from "lucide-react";

import labImage from "../../../assets/about/lab.jpg";
import libraryImage from "../../../assets/about/library.jpg";
import campusImage from "../../../assets/about/entrance.jpg";
import { Link } from "react-router-dom";

function Facilities() {
const facilities = [
  {
    title: "Advanced Learning Spaces",
    text: "Computer laboratories and practical facilities that support technical learning.",
    image: labImage,
    link: "/gallery#lab",
  },
  {
    title: "Library & Knowledge Resources",
    text: "A learning resource centre that supports reading, research, and self-learning.",
    image: libraryImage,
    link: "/gallery#library",
  },
  {
    title: "Student-Centred Campus",
    text: "An academic environment with central facilities and spaces for campus life.",
    image: campusImage,
    link: "/gallery#campus",
  },
];

  return (
    <section className="facilities-section">
      <div className="container">
        <div className="about-section-intro about-section-intro-light">
          <p className="about-eyebrow">CAMPUS EXPERIENCE</p>
          <h2 className="about-heading">Facilities that support every learner</h2>
          <p>
            CKPCET brings academics, resources, and student life together in
            one connected campus environment.
          </p>
        </div>

        <div className="row g-4">
          {facilities.map((facility) => (
            <div className="col-lg-4" key={facility.title}>
              <article className="facility-card">
                <div className="facility-image-wrap">
                  <img src={facility.image} alt={facility.title} />
                </div>

                <div className="facility-card-content">
                  <h3>{facility.title}</h3>
                  <p>{facility.text}</p>
                  <Link to={facility.link} className="facility-link">
  Explore Facility <ArrowUpRight size={18} />
</Link>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Facilities;