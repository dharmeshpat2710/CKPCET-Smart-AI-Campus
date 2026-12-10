import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import departments from "../../data/departmentsData";

import "./DepartmentDetails.css";

function DepartmentDetails() {

  const { slug } = useParams();

  const department = departments.find(
    (dept) => dept.slug === slug
  );

  if (!department) {
    return (
      <div className="container py-5">
        <h2>Department Not Found</h2>

        <Link to="/departments">
          ← Back to Departments
        </Link>
      </div>
    );
  }

  const Icon = department.icon;

  return (

    <main className="department-details-page">

      <section className="department-hero">

  <div className="container">

    <div className="department-breadcrumb">

      <Link to="/">Home</Link>

      <span>/</span>

      <Link to="/departments">Departments</Link>

      <span>/</span>

      <strong>{department.name}</strong>

    </div>

    <div className="hero-icon">

      <Icon size={70} />

    </div>

    <h1>{department.name}</h1>

    <p>{department.description}</p>

    <div className="department-info">

      <div>

        <h4>Intake</h4>

        <span>{department.intake}</span>

      </div>

      <div>

        <h4>Duration</h4>

        <span>4 Years</span>

      </div>

      <div>

        <h4>Affiliation</h4>

        <span>GTU</span>

      </div>

    </div>

  </div>

</section>

     <section className="department-about">

<div className="container">

<div className="row align-items-center g-5">

<div className="col-lg-7">

<p className="department-kicker">

ABOUT THE DEPARTMENT

</p>

<h2>

{department.name}

</h2>

<p className="department-about-text">

{department.about}

</p>

</div>

<div className="col-lg-5">

<div className="department-info-card">

    <h3>Department Information</h3>

    <div className="department-detail-row">
        <span>Programme</span>
        <strong>B.E.</strong>
    </div>

    <div className="department-detail-row">
        <span>Duration</span>
        <strong>4 Years</strong>
    </div>

    <div className="department-detail-row">
        <span>Intake</span>
        <strong>60</strong>
    </div>

    <div className="department-detail-row">
        <span>Affiliation</span>
        <strong>GTU</strong>
    </div>

    <div className="department-detail-row">
        <span>Approval</span>
        <strong>AICTE</strong>
    </div>

</div>

</div>

</div>

</div>

</section>
{/* ================= DEPARTMENT HIGHLIGHTS ================= */}

<section className="department-highlights">

  <div className="container">

    <div className="section-heading">

      <p className="department-kicker">
        WHY CHOOSE US
      </p>

      <h2>Department Highlights</h2>

      <p>
        The Department provides an industry-oriented learning environment with
        modern laboratories, experienced faculty, practical exposure, and
        excellent placement opportunities.
      </p>

    </div>

    <div className="row g-4">

      {department.highlights.map((item,index)=>(

        <div className="col-lg-4 col-md-6" key={index}>

          <div className="highlight-card">

            <div className="highlight-icon">

              {item.icon}

            </div>

            <h4>{item.title}</h4>

            <p>{item.description}</p>

          </div>

        </div>

      ))}

    </div>

  </div>

</section>

{/* ================= LABORATORIES ================= */}

<section className="department-labs">

<div className="container">

<div className="section-heading">

<p className="department-kicker">

PRACTICAL LEARNING

</p>

<h2>

Modern Laboratories

</h2>

</div>

<div className="row g-4">

{department.laboratories.map((lab,index)=>(

<div className="col-lg-4 col-md-6"

key={index}>

<div className="lab-card">

<div className="lab-number">

{String(index+1).padStart(2,"0")}

</div>

<h4>

{lab}

</h4>

<p>

Practical laboratory equipped with modern hardware and software.

</p>

</div>

</div>

))}

</div>

</div>

</section>
{/* ================= CAREER OPPORTUNITIES ================= */}

<section className="career-section">

<div className="container">

<div className="section-heading">

<p className="department-kicker">

CAREER PATHS

</p>

<h2>

Career Opportunities

</h2>

</div>

<div className="row g-4">

{department.careers.map((career,index)=>(

<div className="col-lg-3 col-md-6"

key={index}>

<div className="career-card">

<div className="career-icon">

🚀

</div>

<h4>

{career}

</h4>

</div>

</div>

))}

</div>

</div>

</section>
{/* ================= PLACEMENT SECTION ================= */}

<section className="department-placement">

  <div className="row g-4">

<div className="col-lg-3">

<div className="placement-stat-card">

<h3>{department.placement.placementRate}</h3>

<span>Placement Rate</span>

</div>

</div>

<div className="col-lg-3">

<div className="placement-stat-card">

<h3>{department.placement.highestPackage}</h3>

<span>Highest Package</span>

</div>

</div>

<div className="col-lg-3">

<div className="placement-stat-card">

<h3>{department.placement.averagePackage}</h3>

<span>Average Package</span>

</div>

</div>

<div className="col-lg-3">

<div className="placement-stat-card">

<h3>{department.placement.recruiters}</h3>

<span>Recruiters</span>

</div>

</div>

</div>
</section>

{/* ================= CONTACT ================= */}

<section className="department-contact">

  <div className="container">

    <div className="contact-card">

      <p className="department-kicker">
        CONTACT
      </p>

      <h2>Contact {department.name}</h2>

      <div className="contact-info">

        <div className="contact-item">
          <h5>Email</h5>
          <p>{department.contact.email}</p>
        </div>

        <div className="contact-item">
          <h5>Phone</h5>
          <p>{department.contact.phone}</p>
        </div>

        <div className="contact-item">
          <h5>Office</h5>
          <p>{department.contact.office}</p>
        </div>

        <div className="contact-item">
          <h5>Office Hours</h5>
          <p>{department.contact.timing}</p>
        </div>

      </div>

    </div>

  </div>

</section>
{/* ================= CTA ================= */}

<section className="department-cta">

<div className="container">

<div className="department-cta-box">

<h2>

Ready to Join the Department?

</h2>

<p>

Start your engineering journey with CKPCET and become
part of an innovative learning community.

</p>

<div className="department-cta-buttons">

<Link
to="/admissions"
className="cta-primary"
>

Apply Now

</Link>

<Link
to="/contact"
className="cta-secondary"
>

Contact Department

</Link>

</div>

</div>

</div>

</section>
    </main>

  );

}

export default DepartmentDetails;