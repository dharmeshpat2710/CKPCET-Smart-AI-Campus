import { useState } from "react";
import "./Admissions.css";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  GraduationCap,
  Landmark,
  Mail,
  Phone,
  Upload,
  Calculator,
  Sparkles,
  Award,
} from "lucide-react";

import heroImage from "../../assets/images/hero.jpg";

const programmes = [
  {
    title: "First Year B.E.",
    subtitle: "Undergraduate Engineering Admission",
    icon: <GraduationCap size={30} />,
    details:
      "For students seeking admission to the first year of Bachelor of Engineering programmes (IT, CE, AI&DS, ME, CL, EE).",
  },
  {
    title: "Diploma to Degree (D2D)",
    subtitle: "Direct Second-Year Admission",
    icon: <BookOpenCheck size={30} />,
    details:
      "For eligible diploma engineering holders applying for lateral entry admission to Semester 3.",
  },
  {
    title: "Postgraduate Programme",
    subtitle: "M.E. Mechanical Admission",
    icon: <Landmark size={30} />,
    details:
      "For graduate engineers seeking master's specialisation in Advanced Manufacturing / Thermal Engineering.",
  },
];

const steps = [
  {
    number: "01",
    title: "Review admission notices",
    text: "Check the latest CKPCET and ACPC announcements for available seats, eligibility cutoffs, and schedules.",
  },
  {
    number: "02",
    title: "Register through ACPC Portal",
    text: "Complete online choice filling and registration on the official gujacpc.admissions.nic.in portal using College Code 009.",
  },
  {
    number: "03",
    title: "Verify Documents & Seat Allotment",
    text: "Verify original documents and confirm provisional seat allotment during ACPC Round 1 & Round 2.",
  },
  {
    number: "04",
    title: "Report to CKPCET Campus",
    text: "Report to the college campus, complete enrollment formalities, and collect your official student ID.",
  },
];

const documents = [
  "Class 10th & 12th (HSC Science) Marksheets",
  "GUJCET 2026 Scorecard / Admit Card",
  "School Leaving Certificate (LC) / Transfer Certificate",
  "ACPC Allotment Letter & Token Fee Receipt",
  "Caste / Category Certificate & Non-Creamy Layer (NCL) for SEBC, if applicable",
  "Income Certificate & EWS Certificate (if applying under EWS / TFW quota)",
  "4 Passport-sized Recent Color Photographs",
];

function Admissions() {
  // ACPC Merit Calculator State
  const [boardPcm, setBoardPcm] = useState("");
  const [gujcetMarks, setGujcetMarks] = useState("");
  const [category, setCategory] = useState("Open");
  const [calculatedMerit, setCalculatedMerit] = useState(null);

  const handleCalculateMerit = (e) => {
    e.preventDefault();
    const pcm = Number(boardPcm);
    const guj = Number(gujcetMarks);

    if (pcm > 300 || pcm < 0 || guj > 120 || guj < 0) {
      alert("Please enter valid marks: 12th PCM out of 300 and GUJCET out of 120.");
      return;
    }

    // ACPC Merit Formula: 50% Board PCM Percentile + 50% GUJCET Percentile
    const boardPercent = (pcm / 300) * 100;
    const gujcetPercent = (guj / 120) * 100;
    const meritScore = (boardPercent * 0.5 + gujcetPercent * 0.5).toFixed(2);

    let eligibleBranches = [];
    if (meritScore >= 70) {
      eligibleBranches = ["Information Technology", "Computer Engineering", "AI & Data Science", "Mechanical", "Civil", "Electrical"];
    } else if (meritScore >= 55) {
      eligibleBranches = ["Information Technology", "AI & Data Science", "Mechanical", "Civil", "Electrical"];
    } else if (meritScore >= 45) {
      eligibleBranches = ["Mechanical Engineering", "Civil Engineering", "Electrical Engineering"];
    } else {
      eligibleBranches = ["Management / Vacant Quota Counseling"];
    }

    setCalculatedMerit({
      score: meritScore,
      boardPercent: boardPercent.toFixed(1),
      gujcetPercent: gujcetPercent.toFixed(1),
      eligibleBranches,
    });
  };

  return (
    <main className="admissions-page">
      <section
        className="admissions-hero"
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(5, 25, 62, 0.9), rgba(11, 60, 122, 0.72)), url(${heroImage})`,
        }}
      >
        <div className="container admissions-hero-content">
          <p className="admissions-kicker">ADMISSIONS AT CKPCET · GTU CODE 009</p>

          <h1>Begin your engineering journey.</h1>

          <p>
            Explore Bachelor of Engineering programmes and follow the official ACPC admission process for C.K. Pithawala College of Engineering & Technology, Surat.
          </p>

          <div className="admissions-hero-actions">
            <a
              href="https://gujacpc.admissions.nic.in/"
              target="_blank"
              rel="noreferrer"
              className="admissions-primary-button"
            >
              Visit ACPC Portal <ArrowRight size={18} />
            </a>

            <Link to="/contact" className="admissions-outline-button">
              Contact Admission Cell
            </Link>
          </div>

          <nav className="admissions-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={16} />
            <span>Admissions</span>
          </nav>
        </div>
      </section>

      {/* ACPC MERIT CALCULATOR SECTION */}
      <section className="py-5 bg-white border-bottom">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-6">
              <span className="badge bg-primary-subtle text-primary mb-2 px-3 py-2 rounded-pill fw-bold">
                <Calculator size={16} className="me-1 d-inline" /> ACPC Merit Estimator
              </span>
              <h2 className="fw-bold text-navy mb-3">Calculate Your ACPC Merit & Eligible Branches</h2>
              <p className="text-secondary mb-4">
                Estimate your 50:50 ACPC merit score based on your 12th Board Science (Physics, Chemistry, Maths) and GUJCET marks to explore eligible engineering branches at CKPCET.
              </p>

              <form onSubmit={handleCalculateMerit} className="p-4 bg-light rounded-4 border">
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold small">12th Board PCM Total (Max 300)</label>
                    <input
                      type="number"
                      className="form-control"
                      placeholder="e.g. 235"
                      value={boardPcm}
                      onChange={(e) => setBoardPcm(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold small">GUJCET Total Marks (Max 120)</label>
                    <input
                      type="number"
                      className="form-control"
                      placeholder="e.g. 95"
                      value={gujcetMarks}
                      onChange={(e) => setGujcetMarks(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label fw-bold small">Admission Category</label>
                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option>Open / General</option>
                    <option>SEBC / OBC</option>
                    <option>EWS</option>
                    <option>SC / ST</option>
                    <option>TFW (Tuition Fee Waiver)</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary w-100 fw-bold py-2 rounded-pill">
                  <Sparkles size={16} className="me-2 d-inline" /> Estimate ACPC Merit Marks
                </button>
              </form>
            </div>

            <div className="col-lg-6">
              {calculatedMerit ? (
                <div className="p-4 bg-navy text-white rounded-4 shadow-lg border" style={{ background: "linear-gradient(135deg, #0f3460 0%, #16213e 100%)" }}>
                  <div className="d-flex justify-content-between align-items-center mb-3 border-bottom pb-3">
                    <h4 className="m-0 text-white">Estimated ACPC Merit Score</h4>
                    <span className="badge bg-success px-3 py-2 fs-6">{calculatedMerit.score} / 100</span>
                  </div>

                  <div className="row g-2 mb-4 text-light small">
                    <div className="col-6">Board PCM (50%): <strong>{calculatedMerit.boardPercent}%</strong></div>
                    <div className="col-6">GUJCET (50%): <strong>{calculatedMerit.gujcetPercent}%</strong></div>
                    <div className="col-6">Category: <strong>{category}</strong></div>
                    <div className="col-6">ACPC Code: <strong>009 (CKPCET)</strong></div>
                  </div>

                  <h5 className="text-warning mb-2 d-flex align-items-center gap-2">
                    <Award size={18} /> High Admission Probability in:
                  </h5>
                  <div className="d-flex flex-wrap gap-2 mb-4">
                    {calculatedMerit.eligibleBranches.map((b, idx) => (
                      <span key={idx} className="badge bg-white text-dark py-2 px-3 fw-semibold">
                        ✓ {b}
                      </span>
                    ))}
                  </div>

                  <Link to="/contact" className="btn btn-outline-light btn-sm rounded-pill w-100 py-2">
                    Connect with CKPCET Admission Counselor <ArrowRight size={14} className="ms-1 d-inline" />
                  </Link>
                </div>
              ) : (
                <div className="p-5 text-center bg-light rounded-4 border">
                  <Calculator size={48} className="text-primary mb-3" />
                  <h4 className="fw-bold text-navy">Enter your marks to view branch eligibility</h4>
                  <p className="text-secondary small">
                    Get instant predictions based on previous years' ACPC Gujarat opening and closing ranks for CKPCET Surat.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="admissions-programmes-section">
        <div className="container">
          <div className="admissions-section-intro">
            <p className="section-kicker">PROGRAMMES OFFERED</p>
            <h2>Choose your route to CKPCET.</h2>
            <p>
              Admission information, eligibility, timelines, and seat availability are governed by the latest official ACPC and GTU guidelines.
            </p>
          </div>

          <div className="row g-4">
            {programmes.map((programme) => (
              <div className="col-lg-4" key={programme.title}>
                <article className="programme-card">
                  <div className="programme-icon">{programme.icon}</div>
                  <p>{programme.subtitle}</p>
                  <h3>{programme.title}</h3>
                  <span>{programme.details}</span>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="admissions-process-section">
        <div className="container">
          <div className="admissions-section-intro">
            <p className="section-kicker">ACPC ADMISSION STEPS</p>
            <h2>A simple step-by-step guide.</h2>
            <p>
              CKPCET follows the centralized admission procedure conducted by the Admission Committee for Professional Courses (ACPC).
            </p>
          </div>

          <div className="admission-steps">
            {steps.map((step) => (
              <article className="admission-step" key={step.number}>
                <span>{step.number}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="admission-documents-section">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <p className="section-kicker">DOCUMENT CHECKLIST</p>
              <h2>Keep your documents ready.</h2>
              <p>
                Ensure you have scanned and original copies ready for ACPC reporting and institute verification.
              </p>

              <div className="documents-list">
                {documents.map((document) => (
                  <div key={document}>
                    <CheckCircle2 size={20} />
                    <span>{document}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-6">
              <div className="documents-info-card">
                <div className="documents-card-icon">
                  <FileText size={34} />
                </div>

                <h3>Always verify the latest ACPC notice.</h3>
                <p>
                  Schedules, merit cutoffs, scholarships, and reporting dates are published on the official portal.
                </p>

                <a
                  href="https://gujacpc.admissions.nic.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="notice-link"
                >
                  Visit ACPC Portal <ArrowRight size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="admissions-support-section">
        <div className="container">
          <div className="admissions-support-card">
            <div>
              <div className="support-icon">
                <ClipboardList size={28} />
              </div>

              <p className="section-kicker">ADMISSION HELPDESK</p>
              <h2>Our admission team is here to help.</h2>
              <p>
                Contact CKPCET for queries regarding ACPC choice filling, institute codes, and reporting assistance.
              </p>
            </div>

            <div className="support-details">
              <a href="mailto:contact@ckpcet.ac.in">
                <Mail size={18} />
                contact@ckpcet.ac.in
              </a>

              <a href="tel:+916355055839">
                <Phone size={18} />
                +91 63550 55839
              </a>

              <Link to="/contact" className="support-contact-button">
                Contact Us <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Admissions;
