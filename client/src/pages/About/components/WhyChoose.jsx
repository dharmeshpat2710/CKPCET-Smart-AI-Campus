import {
  BriefcaseBusiness,
  Building2,
  FlaskConical,
  Handshake,
  Lightbulb,
  UsersRound,
} from "lucide-react";

function WhyChoose() {
  const reasons = [
    {
      icon: <UsersRound size={28} />,
      title: "Experienced Faculty",
      text: "Guidance from qualified faculty members focused on academic and professional development.",
    },
    {
      icon: <FlaskConical size={28} />,
      title: "Practical Learning",
      text: "Laboratories, workshops, computing facilities, and hands-on academic activities.",
    },
    {
      icon: <Handshake size={28} />,
      title: "Industry Exposure",
      text: "Industrial visits, expert lectures, training, workshops, and collaborative learning.",
    },
    {
      icon: <BriefcaseBusiness size={28} />,
      title: "Career Readiness",
      text: "A focus on employability, communication, professional skills, and entrepreneurship.",
    },
    {
      icon: <Lightbulb size={28} />,
      title: "Innovation Culture",
      text: "An environment that encourages research, ideas, problem-solving, and innovation.",
    },
    {
      icon: <Building2 size={28} />,
      title: "Campus Resources",
      text: "Academic, central, sports, and student-support facilities for a balanced campus life.",
    },
  ];

  return (
    <section className="why-choose-section">
      <div className="container">
        <div className="about-section-intro">
          <p className="about-eyebrow">THE CKPCET EXPERIENCE</p>
          <h2 className="about-heading">Why choose CKPCET?</h2>
          <p>
            A campus designed to help students learn, build confidence, and
            prepare for professional opportunities.
          </p>
        </div>

        <div className="row g-4">
          {reasons.map((reason) => (
            <div className="col-md-6 col-lg-4" key={reason.title}>
              <article className="why-card">
                <div className="why-icon">{reason.icon}</div>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default WhyChoose;