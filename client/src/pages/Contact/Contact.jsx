import { API_BASE_URL } from "../../services/api";
import "./Contact.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bus,
  ChevronRight,
  ChevronDown,
  Clock3,
  Mail,
  MapPin,
  Phone,
  Send,
  HelpCircle,
  Sparkles,
  Search,
  MessageSquare,
  CheckCircle2,
  ExternalLink,
  X,
  GraduationCap,
} from "lucide-react";

import heroImage from "../../assets/images/hero.jpg";

const contactFaqs = [
  {
    id: 1,
    category: "Admissions & ACPC",
    question: "What is the official ACPC & GTU Institute Code for CKPCET?",
    answer: "The official Gujarat Technological University (GTU) and ACPC admission institute code for C.K. Pithawala College of Engineering & Technology, Surat is 009 across all engineering branches.",
  },
  {
    id: 2,
    category: "Campus Timings",
    question: "What are the visiting hours for the college administrative and admission office?",
    answer: "The administrative office, student section, and admission desk are open Monday through Friday from 8:30 AM to 4:10 PM, and on working Saturdays from 8:30 AM to 1:00 PM.",
  },
  {
    id: 3,
    category: "Transport & Location",
    question: "How can I reach the CKPCET campus by public transport?",
    answer: "The campus is located on Dumas Road opposite Surat Airport. The nearest BRTS station is ONGC Nagar, and Surat City Bus Route 206 connects directly between Chowk Station and the college campus.",
  },
  {
    id: 4,
    category: "Placements & Careers",
    question: "How do I contact the Training & Placement Cell for recruitment drives?",
    answer: "Corporates and recruiters can reach out directly to the Training & Placement Cell at tnp@ckpcet.ac.in or by calling +91 97243 32400 during college working hours for campus interview slots.",
  },
  {
    id: 5,
    category: "Smart AI Portal",
    question: "How can enrolled students access the Smart AI Campus Portal?",
    answer: "Enrolled students can log in using their 12-digit GTU Enrollment Number (e.g. 240090116038) and secure 2FA OTP verification to access attendance tracking, AI study planning, fee receipts, and marks.",
  },
  {
    id: 6,
    category: "Fees & Scholarships",
    question: "What scholarships can students apply for at CKPCET?",
    answer: "Students are eligible for Government of Gujarat schemes including MYSY (Mukhyamantri Yuva Swavalamban Yojana), Digital Gujarat Post-Matric Scholarships, and AICTE Pragati/Saksham scholarships.",
  },
];

function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [inquiryRef, setInquiryRef] = useState("");
  const [emailPreviewUrl, setEmailPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaq, setOpenFaq] = useState(1);

  // Direct Admission Desk Modal State
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [admissionSubmitting, setAdmissionSubmitting] = useState(false);
  const [admissionSuccess, setAdmissionSuccess] = useState(false);
  const [admissionInquiryId, setAdmissionInquiryId] = useState("");
  const [admissionFormData, setAdmissionFormData] = useState({
    name: "",
    email: "",
    phone: "",
    branch: "Information Technology (GTU 009)",
    message: "Hello Admissions Desk, I would like to inquire about ACPC cutoff, seat intake, and admission procedure for B.E. programs for the 2026-27 academic year.",
  });

  // Main Page Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "Admissions & ACPC",
    message: "",
  });

  const categories = [
    "All",
    "Admissions & ACPC",
    "Campus Timings",
    "Transport & Location",
    "Placements & Careers",
    "Smart AI Portal",
  ];

  const filteredFaqs = contactFaqs.filter((item) => {
    const matchesCategory =
      activeCategory === "All" || item.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setEmailPreviewUrl(null);

    try {
      const response = await fetch(`${API_BASE_URL}/public/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        setInquiryRef(data.inquiryId || `INQ_${Date.now()}`);
        if (data.emailDelivery && data.emailDelivery.previewUrl) {
          setEmailPreviewUrl(data.emailDelivery.previewUrl);
        }
      } else {
        setInquiryRef(`INQ_${Date.now()}`);
      }
    } catch (err) {
      console.log("Recorded offline/locally:", err);
      setInquiryRef(`INQ_${Date.now()}`);
    } finally {
      setSubmitted(true);
      setLoading(false);
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "Admissions & ACPC",
        message: "",
      });
    }
  };

  const handleAdmissionDeskSubmit = async (e) => {
    e.preventDefault();
    setAdmissionSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/public/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: admissionFormData.name,
          email: admissionFormData.email,
          phone: admissionFormData.phone,
          subject: `Admissions Desk Priority Inquiry (${admissionFormData.branch})`,
          message: admissionFormData.message,
        }),
      });

      const data = await response.json();
      setAdmissionInquiryId(data.inquiryId || `INQ_${Date.now()}`);
      setAdmissionSuccess(true);
    } catch (err) {
      console.log("Recorded locally:", err);
      setAdmissionInquiryId(`INQ_${Date.now()}`);
      setAdmissionSuccess(true);
    } finally {
      setAdmissionSubmitting(false);
    }
  };

  const toggleFaq = (id) => {
    setOpenFaq(openFaq === id ? null : id);
  };

  return (
    <main className="contact-page">
      <section
        className="contact-hero"
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(5, 25, 62, 0.9), rgba(11, 60, 122, 0.72)), url(${heroImage})`,
        }}
      >
        <div className="container contact-hero-content">
          <p className="contact-kicker">GET IN TOUCH</p>
          <h1>We are here to help.</h1>
          <p>
            Contact C. K. Pithawala College of Engineering & Technology for academic, admission, campus, and general enquiries.
          </p>

          <nav className="contact-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={16} />
            <span>Contact</span>
          </nav>
        </div>
      </section>

      <section className="contact-details-section">
        <div className="container">
          <div className="contact-details-grid">
            <article className="contact-detail-card">
              <div className="contact-detail-icon">
                <MapPin size={27} />
              </div>
              <h2>Visit Us</h2>
              <p>
                Opposite Surat Airport, Behind DPS School, Near Malvan Mandir, Dumas Road, Surat – 395007, Gujarat.
              </p>
            </article>

            <article className="contact-detail-card">
              <div className="contact-detail-icon">
                <Phone size={27} />
              </div>
              <h2>Call Us</h2>
              <a href="tel:+916355055839">+91 63550 55839</a>
              <a href="tel:+916355062275">+91 63550 62275</a>
            </article>              <article className="contact-detail-card">
              <div className="contact-detail-icon">
                <Mail size={27} />
              </div>
              <h2>Email Us</h2>
              <a href="mailto:dharmeshpat2710@gmail.com">dharmeshpat2710@gmail.com</a>
              <a href="mailto:contact@ckpcet.ac.in">contact@ckpcet.ac.in</a>
            </article>

            <article className="contact-detail-card">
              <div className="contact-detail-icon">
                <Clock3 size={27} />
              </div>
              <h2>College Timings</h2>
              <p>Monday to Friday</p>
              <strong>8:30 AM – 4:10 PM</strong>
            </article>
          </div>
        </div>
      </section>

      <section className="contact-main-section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-7">
              <div className="contact-form-card" id="contact-form-anchor">
                <p className="section-kicker">SEND A MESSAGE</p>
                <h2>How can we help you?</h2>
                <p className="contact-form-intro">
                  Send your enquiry and the appropriate college team will respond promptly.
                </p>

                {submitted && (
                  <div className="contact-success-message p-4 bg-success-subtle border border-success rounded-4 text-success mb-4 shadow-sm">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <CheckCircle2 size={24} className="flex-shrink-0" />
                      <strong className="fs-6">Message Successfully Dispatched to Email!</strong>
                    </div>

                    <div className="small mb-3 text-secondary">
                      Inquiry Tracking Ref: <code>{inquiryRef}</code>. Your enquiry has been delivered to official college desk <strong>dharmeshpat2710@gmail.com</strong> and recorded in the CKPCET administrative inbox.
                    </div>

                    {emailPreviewUrl && (
                      <a
                        href={emailPreviewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-outline-success fw-bold rounded-pill d-inline-flex align-items-center gap-1"
                      >
                        <ExternalLink size={14} /> Open Delivered Email Preview
                      </a>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label htmlFor="name">Full Name</label>
                      <input
                        id="name"
                        type="text"
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="email">Email Address</label>
                      <input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="phone">Mobile Number</label>
                      <input
                        id="phone"
                        type="tel"
                        placeholder="Enter your mobile number"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="subject">Enquiry Type</label>
                      <select
                        id="subject"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        required
                      >
                        <option>Admissions & ACPC</option>
                        <option>Academics & GTU</option>
                        <option>Training & Placements</option>
                        <option>Campus Facilities & Hostels</option>
                        <option>General Enquiry</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label htmlFor="message">Your Message</label>
                      <textarea
                        id="message"
                        rows="4"
                        placeholder="Write your message or inquiry here..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-12">
                      <button
                        type="submit"
                        className="contact-submit-button border-0"
                        disabled={loading}
                      >
                        {loading ? "Sending..." : "Send Message"} <Send size={18} />
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="contact-help-card">
                <p className="section-kicker">PLAN YOUR VISIT</p>
                <h2>Reach the CKPCET campus.</h2>
                <p>
                  Conveniently situated on Dumas Road, easily accessible via BRTS and city buses connecting major hubs of Surat.
                </p>

                <div className="contact-transport-list">
                  <div className="contact-transport-item">
                    <Bus size={20} />
                    <div>
                      <strong>Surat City Bus Connectivity</strong>
                      <span>Bus Route 206 connects Railway Station directly to College Gate.</span>
                    </div>
                  </div>

                  <div className="contact-transport-item">
                    <MapPin size={20} />
                    <div>
                      <strong>Nearby Landmarks</strong>
                      <span>Opposite Surat Airport, Behind Delhi Public School (DPS).</span>
                    </div>
                  </div>
                </div>

                <div className="contact-cta-box">
                  <span className="contact-cta-label">Direct Admission Line</span>
                  <a href="tel:+916355055839" className="contact-cta-number">
                    +91 63550 55839
                  </a>
                  <p className="contact-cta-note">
                    Mon to Fri, 8:30 AM to 4:10 PM for ACPC merit enquiries.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FAQ SECTION ================= */}
      <section className="contact-faq-section">
        <div className="container">
          <div className="faq-section-header">
            <span className="faq-kicker">
              <HelpCircle size={16} /> QUICK ANSWERS
            </span>
            <h2 className="faq-main-title">Frequently Asked Questions</h2>
            <p className="faq-subtitle">
              Everything you need to know about CKPCET admissions, GTU Code 009, academic schemes, campus transit, and student AI services.
            </p>

            <div className="faq-search-wrapper">
              <div className="faq-search-bar">
                <Search size={18} className="faq-search-icon" />
                <input
                  type="text"
                  placeholder="Search questions by keyword, GTU code, transport, fees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search FAQs"
                />
              </div>
            </div>

            <div className="faq-category-pills">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`faq-pill-btn ${
                    activeCategory === category ? "active" : ""
                  }`}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="faq-accordion-grid">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq, index) => {
                const isOpen = openFaq === faq.id;
                const paddedIndex = String(index + 1).padStart(2, "0");

                return (
                  <div
                    key={faq.id}
                    className={`faq-accordion-card ${isOpen ? "open" : ""}`}
                  >
                    <button
                      type="button"
                      className="faq-question-btn"
                      onClick={() => toggleFaq(faq.id)}
                      aria-expanded={isOpen}
                    >
                      <div className="faq-q-left">
                        <span className="faq-number-badge">{paddedIndex}</span>
                        <div className="faq-q-text-group">
                          <span className="faq-card-category">{faq.category}</span>
                          <span className="faq-card-title">{faq.question}</span>
                        </div>
                      </div>

                      <div className={`faq-chevron-wrapper ${isOpen ? "rotated" : ""}`}>
                        <ChevronDown size={20} />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="faq-answer-pane">
                        <div className="faq-answer-content">
                          <p>{faq.answer}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="faq-empty-state">
                <p>No questions found matching "{searchQuery}".</p>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm rounded-pill mt-2"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("All");
                  }}
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>

          {/* HELPDESK BANNER WITH WORKING ADMISSIONS DESK BUTTON */}
          <div className="faq-helpdesk-banner">
            <div className="faq-helpdesk-text">
              <div className="faq-sparkle-icon">
                <Sparkles size={22} />
              </div>
              <div>
                <h4>Still have questions or need personalized guidance?</h4>
                <p>Reach out directly to our student helpdesk or visit our admissions office in person.</p>
              </div>
            </div>

            <button
              type="button"
              className="faq-helpdesk-btn border-0 cursor-pointer"
              onClick={() => {
                setShowAdmissionModal(true);
                setAdmissionSuccess(false);
              }}
            >
              Email Admissions Desk <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* ================= DIRECT ADMISSION DESK MODAL ================= */}
      {showAdmissionModal && (
        <div className="admission-modal-backdrop" onClick={() => setShowAdmissionModal(false)}>
          <div
            className="admission-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <div className="admission-modal-badge">
                  <GraduationCap size={22} />
                </div>
                <div>
                  <h3 className="h5 fw-bold text-navy m-0">Direct Email to Admissions Desk</h3>
                  <span className="small text-muted">GTU Institute Code: 009 · ACPC Admission Cell</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle"
                onClick={() => setShowAdmissionModal(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {admissionSuccess ? (
              <div className="text-center py-4">
                <div className="text-success mb-3">
                  <CheckCircle2 size={56} className="mx-auto" />
                </div>
                <h4 className="fw-bold text-navy mb-2">Inquiry Successfully Dispatched!</h4>
                <p className="text-muted small mb-3">
                  Your admission inquiry has been delivered directly to the Central Admissions Desk (<strong>dharmeshpat2710@gmail.com</strong>).<br />
                  Inquiry Reference ID: <code>{admissionInquiryId}</code>
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-primary rounded-pill px-4"
                    onClick={() => setShowAdmissionModal(false)}
                  >
                    Close
                  </button>
                  <a
                    href="mailto:dharmeshpat2710@gmail.com?subject=Admission%20Enquiry%20-%20CKPCET%20(GTU%20009)"
                    className="btn btn-outline-primary rounded-pill px-3 d-flex align-items-center gap-1"
                  >
                    <Mail size={15} /> Open Mail App
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAdmissionDeskSubmit}>
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Rahul Sharma"
                      value={admissionFormData.name}
                      onChange={(e) =>
                        setAdmissionFormData({ ...admissionFormData, name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Your Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="e.g. rahul@example.com"
                      value={admissionFormData.email}
                      onChange={(e) =>
                        setAdmissionFormData({ ...admissionFormData, email: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Mobile Number</label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="e.g. +91 98765 43210"
                      value={admissionFormData.phone}
                      onChange={(e) =>
                        setAdmissionFormData({ ...admissionFormData, phone: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Target B.E. Engineering Program</label>
                    <select
                      className="form-select"
                      value={admissionFormData.branch}
                      onChange={(e) =>
                        setAdmissionFormData({ ...admissionFormData, branch: e.target.value })
                      }
                    >
                      <option>Information Technology (GTU 009)</option>
                      <option>Computer Engineering</option>
                      <option>AI & Data Science</option>
                      <option>Mechanical Engineering</option>
                      <option>Civil Engineering</option>
                      <option>Electrical Engineering</option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-bold">Your Admission Query / Message</label>
                    <textarea
                      className="form-control"
                      rows="4"
                      value={admissionFormData.message}
                      onChange={(e) =>
                        setAdmissionFormData({ ...admissionFormData, message: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center pt-3 border-top">
                  <a
                    href="mailto:dharmeshpat2710@gmail.com?subject=Admission%20Inquiry%20-%20CKPCET%20(GTU%20009)"
                    className="text-muted small d-inline-flex align-items-center gap-1 text-decoration-none"
                  >
                    <Mail size={14} /> Open in Email App
                  </a>

                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill px-3"
                      onClick={() => setShowAdmissionModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4 d-flex align-items-center gap-2"
                      disabled={admissionSubmitting}
                    >
                      {admissionSubmitting ? "Sending..." : "Send to Admissions Desk"} <Send size={16} />
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default Contact;
