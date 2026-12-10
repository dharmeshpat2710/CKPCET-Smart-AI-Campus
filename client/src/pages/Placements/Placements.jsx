import "./Placements.css";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  ClipboardCheck,
  GraduationCap,
  Mail,
  Phone,
  Presentation,
  Target,
  UsersRound,
} from "lucide-react";

import heroImage from "../../assets/images/hero.jpg";

const processSteps = [
  {
    number: "01",
    title: "Pre-Placement Talk",
    text: "Companies introduce their organisation, opportunities, role expectations, and recruitment process to students.",
    icon: <Presentation size={25} />,
  },
  {
    number: "02",
    title: "Assessment & Interview",
    text: "Eligible students participate in written tests, group discussions, technical rounds, and personal interviews.",
    icon: <ClipboardCheck size={25} />,
  },
  {
    number: "03",
    title: "Result Declaration",
    text: "Recruitment outcomes are communicated to students through the Training and Placement Cell.",
    icon: <Award size={25} />,
  },
];

const preparationItems = [
  "Career guidance and placement orientation",
  "Mock placement drives and interview practice",
  "Industrial training during summer vacations",
  "Workshops, expert talks, and skill-development programmes",
  "Student Placement Committee participation",
  "Industry interaction and recruitment coordination",
];

const companies = [
  "Adani Group",
  "ABB",
  "Atul Limited",
  "Ashok Leyland",
  "Bosch",
  "Bigscal Technologies",
  "Artoon Solutions",
  "Birla Copper",
  "Cairn Energy",
  "AMDOCs",
  "L&T EWAC",
  "3Di Systems",
];

function Placements() {
  return (
    <main className="placements-page">
      <section
        className="placements-hero"
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(5, 25, 62, 0.9), rgba(11, 60, 122, 0.72)), url(${heroImage})`,
        }}
      >
        <div className="container placements-hero-content">
          <p className="placements-kicker">TRAINING & PLACEMENT</p>

          <h1>Preparing students for professional success.</h1>

          <p>
            CKPCET supports students through career guidance, industry
            interaction, skill development, training, and campus recruitment
            opportunities.
          </p>

          <div className="placements-hero-actions">
            <a
              href="https://ckpcet.ac.in/trainning-and-placement/about/contact-us"
              target="_blank"
              rel="noreferrer"
              className="placements-primary-button"
            >
              Contact T&P Cell <ArrowRight size={18} />
            </a>

            <a
              href="https://ckpcet.ac.in/trainning-and-placement/campus-placements/procedure"
              target="_blank"
              rel="noreferrer"
              className="placements-outline-button"
            >
              View Placement Procedure
            </a>
          </div>

          <nav className="placements-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={16} />
            <span>Placements</span>
          </nav>
        </div>
      </section>

      <section className="placements-overview-section">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <p className="section-kicker">CAREER DEVELOPMENT AT CKPCET</p>

              <h2>Training that connects academics with industry.</h2>

              <p>
                The Training and Placement Cell helps students prepare for
                professional opportunities through coordinated placement
                activities, industrial exposure, training programmes, and
                interaction with organisations.
              </p>

              <p>
                Career preparation is treated as an ongoing process, helping
                students strengthen communication, technical confidence,
                workplace readiness, and interview skills.
              </p>

              <div className="placement-overview-points">
                <div>
                  <GraduationCap size={22} />
                  <span>Career-focused student development</span>
                </div>

                <div>
                  <BriefcaseBusiness size={22} />
                  <span>Recruitment and industry-connect activities</span>
                </div>

                <div>
                  <Target size={22} />
                  <span>Professional skills and placement preparation</span>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="placement-team-card">
                <div className="team-card-icon">
                  <UsersRound size={31} />
                </div>

                <p className="team-card-kicker">PLACEMENT CELL</p>

                <h3>Training & Placement Team</h3>

                <p>
                  The placement cell coordinates student training, company
                  communication, placement preparation, mock drives, and
                  campus recruitment support.
                </p>

                <div className="team-lead">
                  <CircleUserRound size={28} />
                  <div>
                    <strong>Dr. Reena Popawala</strong>
                    <span>In Charge Head, Training & Placement Cell</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="placement-process-section">
        <div className="container">
          <div className="placements-section-intro">
            <p className="section-kicker">CAMPUS RECRUITMENT PROCESS</p>
            <h2>How the placement process works.</h2>
            <p>
              A structured process helps students understand recruiters,
              demonstrate their skills, and participate confidently.
            </p>
          </div>

          <div className="row g-4">
            {processSteps.map((step) => (
              <div className="col-lg-4" key={step.number}>
                <article className="process-card">
                  <div className="process-card-top">
                    <span>{step.number}</span>
                    <div>{step.icon}</div>
                  </div>

                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="placement-preparation-section">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="preparation-summary-card">
                <Building2 size={36} />

                <p className="section-kicker">INDUSTRY READINESS</p>

                <h2>From classroom learning to career confidence.</h2>

                <p>
                  CKPCET’s training activities aim to complement academic
                  learning with practical awareness, professional behaviour,
                  and exposure to real industry expectations.
                </p>
              </div>
            </div>

            <div className="col-lg-6">
              <p className="section-kicker">STUDENT PREPARATION</p>

              <h2 className="preparation-heading">
                Building skills beyond the syllabus.
              </h2>

              <div className="preparation-list">
                {preparationItems.map((item) => (
                  <div key={item}>
                    <CheckCircle2 size={20} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="recruiters-section">
        <div className="container">
          <div className="placements-section-intro">
            <p className="section-kicker">INDUSTRY ASSOCIATION</p>
            <h2>Organisations associated with CKPCET activities.</h2>
            <p>
              The official CKPCET placement records list organisations from
              technology, manufacturing, energy, automotive, and other sectors.
            </p>
          </div>

          <div className="recruiters-grid">
            {companies.map((company) => (
              <div className="recruiter-card" key={company}>
                {company}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="placements-contact-section">
        <div className="container">
          <div className="placements-contact-card">
            <div>
              <div className="contact-card-icon">
                <BriefcaseBusiness size={29} />
              </div>

              <p className="section-kicker">CONNECT WITH THE T&P CELL</p>

              <h2>Have a placement or training enquiry?</h2>

              <p>
                Students and organisations can connect with the CKPCET Training
                and Placement Cell for placement-related guidance and
                communication.
              </p>
            </div>

            <div className="placement-contact-details">
              <a href="mailto:tnp@ckpcet.ac.in">
                <Mail size={18} />
                tnp@ckpcet.ac.in
              </a>

              <a href="tel:+919724332400">
                <Phone size={18} />
                +91 97243 32400
              </a>

              <Link to="/contact" className="placements-contact-button">
                Contact Us <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Placements;