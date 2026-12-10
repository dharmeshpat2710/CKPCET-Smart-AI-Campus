import { Award, GraduationCap, Landmark, MapPin } from "lucide-react";

import entranceImage from "../../../assets/about/entrance.jpg";

function CollegeInfo() {
  const highlights = [
    {
      icon: <GraduationCap size={24} />,
      title: "GTU Affiliated",
      text: "Affiliated with Gujarat Technological University, Ahmedabad.",
    },
    {
      icon: <Award size={24} />,
      title: "AICTE Approved",
      text: "Focused on quality technical education and professional growth.",
    },
    {
      icon: <Landmark size={24} />,
      title: "Navyug Vidyabhavan Trust",
      text: "Managed by a public education trust serving Surat since 1965.",
    },
    {
      icon: <MapPin size={24} />,
      title: "Surat Campus",
      text: "A peaceful academic environment on the Surat–Dumas Road.",
    },
  ];

  return (
    <section className="about-section">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <div className="about-image-wrap">
              <img
                src={entranceImage}
                alt="CKPCET campus entrance"
                className="about-feature-image"
              />
              <div className="about-image-badge">
                <strong>1998</strong>
                <span>Year of establishment</span>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <p className="about-eyebrow">ABOUT THE INSTITUTE</p>

            <h2 className="about-heading">
              Learning today. Engineering a better tomorrow.
            </h2>

            <p className="about-text">
              C. K. Pithawala College of Engineering & Technology is a
              self-financed engineering institute in Surat. Since beginning its
              academic journey in December 1998, CKPCET has worked to provide a
              disciplined, professional, and student-focused learning
              environment.
            </p>

            <p className="about-text">
              The institute combines academic learning with laboratories,
              workshops, expert lectures, industrial visits, training programs,
              seminars, and co-curricular activities to support the complete
              development of future engineers.
            </p>

            <div className="about-highlights-grid">
              {highlights.map((item) => (
                <article className="about-highlight-card" key={item.title}>
                  <div className="about-highlight-icon">{item.icon}</div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CollegeInfo;