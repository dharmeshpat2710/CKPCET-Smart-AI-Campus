import "./Placement.css";
import {
  Briefcase,
  TrendingUp,
  IndianRupee,
  Building2,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";


const stats = [
  {
    icon: <TrendingUp size={42} />,
    value: "95%",
    title: "Placement Rate",
  },
  {
    icon: <IndianRupee size={42} />,
    value: "₹18 LPA",
    title: "Highest Package",
  },
  {
    icon: <Briefcase size={42} />,
    value: "₹6.8 LPA",
    title: "Average Package",
  },
  {
    icon: <Building2 size={42} />,
    value: "120+",
    title: "Recruiting Companies",
  },
];

const companies = [
  { name: "TCS", role: "Global IT Partner", tier: "Day 1 Recruiter" },
  { name: "Infosys", role: "Premier Recruiter", tier: "Mass Recruiter" },
  { name: "Wipro", role: "Technology Partner", tier: "Tech Leader" },
  { name: "Capgemini", role: "Core Consulting", tier: "Consulting Partner" },
  { name: "Accenture", role: "Digital Enterprise", tier: "Innovation Partner" },
  { name: "IBM", role: "Cloud & AI Partner", tier: "Research & AI" },
  { name: "Cognizant", role: "Enterprise IT", tier: "Enterprise Solutions" },
  { name: "L&T", role: "Engineering Core", tier: "Core Industrial" },
];

function Placement() {
  return (
    <section className="placement">

      <div className="container">

        <h2 className="section-title">
          Placement Highlights
        </h2>

        <p className="section-subtitle">
          Our students are placed in leading companies across India.
        </p>

        <div className="placement-grid">

          {stats.map((item, index) => (
            <div className="placement-card" key={index}>
              <div className="placement-icon">{item.icon}</div>

              <h3>{item.value}</h3>

              <p>{item.title}</p>
            </div>
          ))}

        </div>

        <h3 className="company-heading">
          Top Recruiters
        </h3>

        <div className="company-grid">

          {companies.map((company, index) => (
            <div className="company-card" key={index}>
              <div className="company-badge-icon">
                <Building2 size={22} />
              </div>
              <div className="company-info">
                <strong className="company-name">{company.name}</strong>
                <span className="company-sector">{company.role}</span>
              </div>
            </div>
          ))}

        </div>

   <div className="placement-button-container">
  <Link to="/placements" className="placement-btn">
    View Placement Report
    <ArrowRight size={20} />
  </Link>
</div>

      </div>

    </section>
  );
}

export default Placement;