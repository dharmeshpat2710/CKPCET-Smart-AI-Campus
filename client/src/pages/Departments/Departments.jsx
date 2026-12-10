import "./Departments.css";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Atom,
  Bot,
  Building2,
  ChevronRight,
  CircuitBoard,
  Code2,
  Cpu,
  GraduationCap,
  Lightbulb,
  Settings2,
  Zap,
  FlaskConical,
} from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import heroImage from "../../assets/images/hero.jpg";


const departments = [
  {
    slug: "information-technology",
    title: "Information Technology",
    shortName: "IT",
    icon: <Code2 size={34} />,
    intake: "60",
    description:
      "Build expertise in software development, databases, networking, web technologies, and modern IT solutions.",
    areas: ["Web Technology", "Data Structures", "Networking"],
    color: "blue",
  },
  {
    slug: "computer-engineering",
    title: "Computer Engineering",
    shortName: "CE",
    icon: <Cpu size={34} />,
    intake: "210",
    description:
      "Develop strong computing fundamentals for careers in software, data, cybersecurity, and emerging technologies.",
    areas: ["Programming", "AI & Data", "Computer Networks"],
    color: "purple",
  },
  {
    slug: "civil-engineering",
    title: "Civil Engineering",
    shortName: "Civil",
    icon: <Building2 size={34} />,
    intake: "60",
    description:
      "Learn to plan, design, construct, and maintain infrastructure that supports modern communities.",
    areas: ["Structures", "Transportation", "Environmental"],
    color: "orange",
  },
  {
    slug: "mechanical-engineering",
    title: "Mechanical Engineering",
    shortName: "ME",
    icon: <Settings2 size={34} />,
    intake: "60",
    description:
      "Explore design, manufacturing, thermal sciences, automation, and practical engineering innovation.",
    areas: ["Design", "Manufacturing", "Thermal Engineering"],
    color: "red",
  },
  {
    slug: "electrical-engineering",
    title: "Electrical Engineering",
    shortName: "EE",
    icon: <Zap size={34} />,
    intake: "30",
    description:
      "Study electrical systems, power electronics, machines, renewable energy, and industrial applications.",
    areas: ["Power Systems", "Machines", "Control Systems"],
    color: "yellow",
  },
  {
    slug: "electronics-communication-engineering",
    title: "Electronics & Communication Engineering",
    shortName: "EC",
    icon: <CircuitBoard size={34} />,
    intake: "30",
    description:
      "Gain knowledge of communication systems, embedded electronics, VLSI, signals, and networks.",
    areas: ["Embedded Systems", "VLSI", "Communication"],
    color: "teal",
  },
  {
    slug: "artificial-intelligence-machine-learning",
    title: "Artificial Intelligence & Machine Learning",
    shortName: "AI & ML",
    icon: <Bot size={34} />,
    intake: "30",
    description:
      "Prepare for intelligent systems through machine learning, data analysis, automation, and AI tools.",
    areas: ["Machine Learning", "Data Science", "Automation"],
    color: "green",
  },
  {
    slug: "applied-science",
  title: "Applied Science",
  shortName: "AS",
  icon: <FlaskConical size={34} />,
  intake: "FY Students",
  description:
    "Provides a strong foundation in Mathematics, Physics, Chemistry, English, and basic engineering sciences for first-year students.",

  areas: [
  "Mathematics",
  "Physics",
  "Communication"
],

  color: "indigo",
},
];

function Departments() {
   const location = useLocation();

  useEffect(() => {

    if (location.hash) {

      const section = document.querySelector(location.hash);

      if (section) {

        setTimeout(() => {

          section.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });

        }, 100);

      }

    }

  }, [location]);
  return (
    <main className="departments-page">
      <section
        className="departments-hero"
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(5, 25, 62, 0.9), rgba(11, 60, 122, 0.7)), url(${heroImage})`,
        }}
      >
        <div className="container departments-hero-content">
          <p className="departments-kicker">ACADEMICS AT CKPCET</p>

          <h1>Our Departments</h1>

          <p>
            Explore engineering programmes designed to develop strong
            fundamentals, practical skills, innovation, and professional
            competence.
          </p>

          <nav className="departments-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={16} />
            <span>Departments</span>
          </nav>
        </div>
      </section>

      <section className="departments-intro-section">
        <div className="container">
          <div className="departments-intro">
            <div>
              <p className="section-kicker">ENGINEERING PROGRAMMES</p>
              <h2>Choose a discipline. Shape your future.</h2>
            </div>

            <p>
              CKPCET offers undergraduate engineering programmes across seven
              departments. Each programme combines classroom learning,
              laboratory work, projects, professional skills, and industry
              exposure.
            </p>
          </div>

          <div className="departments-grid">
            {departments.map((department) => (
          <article
  className={`department-card department-card-${department.color}`}
  key={department.title}
>
                <div className="department-card-top">
                  <div className="department-icon">{department.icon}</div>
                  <span className="department-intake">
                    Intake: {department.intake}
                  </span>
                </div>

                <p className="department-short-name">{department.shortName}</p>

                <h3>{department.title}</h3>

                <p className="department-description">
    {department.description}
</p>

<div className="department-tags">
    {department.areas.map((area) => (
        <span key={area}>{area}</span>
    ))}
</div>

<Link
    to={`/departments/${department.slug}`}
    className="department-link"
>
    Explore Department
    <ArrowRight size={18}/>
</Link>
              </article>
            ))}
          </div>
        </div>
      </section>
     
      <section className="departments-learning-section">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <p className="section-kicker">LEARN. BUILD. INNOVATE.</p>

              <h2>More than a degree programme.</h2>

              <p>
                Every department focuses on strengthening subject knowledge and
                helping students apply it to real-world challenges through
                practical sessions, projects, expert lectures, training, and
                technical activities.
              </p>

              <div className="learning-points">
                <div>
                  <Atom size={23} />
                  <span>Practical laboratories and project-based learning</span>
                </div>

                <div>
                  <Lightbulb size={23} />
                  <span>Innovation, research, and problem-solving culture</span>
                </div>

                <div>
                  <GraduationCap size={23} />
                  <span>Academic support for professional and career growth</span>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="programme-summary-card">
                <span>8</span>
                <h3>Undergraduate Engineering Departments</h3>
                <p>
                  Programmes aligned with Gujarat Technological University
                  curriculum and the needs of modern engineering practice.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="departments-cta">
        <div className="container">
          <div className="departments-cta-content">
            <div>
              <p className="section-kicker">START YOUR JOURNEY</p>
              <h2>Find the engineering programme that fits your ambition.</h2>
            </div>

            <Link to="/admissions" className="departments-cta-button">
              Explore Admissions <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Departments;