import "./Departments.css";
import { Link } from "react-router-dom";

import {
  Monitor,
  Cpu,
  Building2,
  Bot,
  Radio,
  Cog,
  Globe,
  FlaskConical,
  ArrowRight,
} from "lucide-react";

const departments = [
  {
    title: "Computer Engineering",
    icon: <Monitor size={42} />,
    link: "/departments#computer-engineering",
  },
  {
    title: "Electrical Engineering",
    icon: <Cpu size={42} />,
    link: "/departments#electrical-engineering",
  },
  {
    title: "Civil Engineering",
    icon: <Building2 size={42} />,
    link: "/departments#civil-engineering",
  },
  {
    title: "Artificial Intelligence & ML",
    icon: <Bot size={42} />,
    link: "/departments#artificial-intelligence-machine-learning",
  },
  {
    title: "Electronics & Communication",
    icon: <Radio size={42} />,
    link: "/departments#electronics-communication",
  },
  {
    title: "Mechanical Engineering",
    icon: <Cog size={42} />,
    link: "/departments#mechanical-engineering",
  },
  {
    title: "Information Technology",
    icon: <Globe size={42} />,
    link: "/departments#information-technology",
  },
 {
title:"Applied Science",
icon:<FlaskConical size={42}/>,
link:"/departments#applied-science"
}
];

function Departments() {
  return (
    <section id="departments" className="departments">
      <div className="container">

        <h2 className="section-title">
          Our Departments
        </h2>

        <p className="section-subtitle">
          Learn • Innovate • Transform
        </p>

        <div className="home-department-grid">

          {departments.map((dept, index) => (
            <div className="home-department-card" key={index}>

              <div className="home-department-icon">
                {dept.icon}
              </div>

              <h3>{dept.title}</h3>

             <Link
    to={dept.link}
    className="department-link"
>
    Explore
    <ArrowRight size={18}/>
</Link>

            </div>
          ))}

        </div>

      </div>
    </section>
  );
}

export default Departments;