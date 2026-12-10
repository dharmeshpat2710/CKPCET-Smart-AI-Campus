import { useState } from "react";
import { Link } from "react-router-dom";
import "./FAQ.css";
import {
  ChevronDown,
  Search,
  HelpCircle,
  Sparkles,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Briefcase,
  Building,
} from "lucide-react";

const faqData = [
  {
    id: 1,
    category: "Admissions & ACPC",
    question: "What is the admission procedure for B.E. programs at CKPCET Surat?",
    answer:
      "Admissions to all Bachelor of Engineering programs (Information Technology, Computer Engineering, AI & Data Science, Mechanical, Civil, Electrical) are conducted centrally through the Admission Committee for Professional Courses (ACPC), Gujarat based on GUJCET and 12th Board PCM percentile scores. Management and NRI quota seats are also processed transparently as per ACPC guidelines.",
  },
  {
    id: 2,
    category: "Smart AI Portal",
    question: "How does the Smart AI Campus Assistant assist students?",
    answer:
      "The Smart AI Assistant provides instant personalized academic answers including attendance risk analysis under the GTU 75% rule, customized 4-week study timetables for Semester 5 subjects, upcoming assignment deadlines, circular summaries, technical interview practice, and resume ATS scoring.",
  },
  {
    id: 3,
    category: "GTU Academics & Fees",
    question: "What is the GTU 75% attendance rule and how does the portal enforce it?",
    answer:
      "Under Gujarat Technological University (GTU) regulations, every student must maintain a minimum of 75% cumulative attendance in theory lectures and practical laboratories to be eligible for end-semester university examinations. The Smart AI Portal dynamically tracks daily attendance and triggers proactive detention warnings when attendance drops below the safety threshold.",
  },
  {
    id: 4,
    category: "GTU Academics & Fees",
    question: "What is the fee structure and how can I pay online?",
    answer:
      "The semester tuition fee is ₹46,200 as determined by the Fee Regulatory Committee (FRC), Gujarat. Students can conveniently pay online through the Student Portal using UPI, Debit/Credit Cards, or Net Banking with instant downloadable digitized receipts. Eligible students can also apply for MYSY and Digital Gujarat scholarships.",
  },
  {
    id: 5,
    category: "Placements & Careers",
    question: "Which companies recruit from CKPCET and what packages are offered?",
    answer:
      "Over 58+ corporate recruiters regularly visit CKPCET including Tata Consultancy Services (TCS), Infosys, Accenture, Capgemini, L&T Infotech, Adani Group, Atul Ltd, and Bosch. The highest salary package reached 18.5 LPA with an average batch package of 6.8 LPA.",
  },
  {
    id: 6,
    category: "Campus Life & Hostels",
    question: "What campus facilities and hostel accommodations are available?",
    answer:
      "CKPCET spans an expansive lush green campus with separate AC/Non-AC boys and girls hostels, 25+ modern engineering labs, a central library with 25,000+ books and IEEE e-journals, cricket grounds, badminton courts, an air-conditioned auditorium, and a hygienic cafeteria.",
  },
  {
    id: 7,
    category: "Smart AI Portal",
    question: "Can faculty generate GTU question papers and lesson plans with AI?",
    answer:
      "Yes! The Faculty AI module allows professors to automatically draft GTU-compliant 30-mark mid-term and 70-mark university question papers mapped directly to Bloom's Taxonomy, create 14-week outcome-based lesson plans, and format lecture notes.",
  },
  {
    id: 8,
    category: "Admissions & ACPC",
    question: "What is the GTU Institute Code for CKPCET Surat?",
    answer:
      "The official Gujarat Technological University (GTU) Institute Code for C.K. Pithawala College of Engineering & Technology, Surat is 009. ACPC College Code is also 009.",
  },
];

function FAQ() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [openItem, setOpenItem] = useState(1);

  const categories = [
    "All",
    "Admissions & ACPC",
    "Smart AI Portal",
    "GTU Academics & Fees",
    "Placements & Careers",
    "Campus Life & Hostels",
  ];

  const filteredFaqs = faqData.filter((item) => {
    const matchesCategory =
      activeCategory === "All" || item.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const toggleAccordion = (id) => {
    setOpenItem(openItem === id ? null : id);
  };

  return (
    <section className="faq-section" id="faq">
      <div className="container">
        <div className="faq-header">
          <span className="faq-kicker">CAMPUS HELP & KNOWLEDGE BASE</span>
          <h2>Frequently Asked Questions</h2>
          <p>
            Find quick answers about admissions, GTU academic rules, the Smart AI assistant, campus facilities, and placement drives at CKPCET Surat.
          </p>
        </div>

        {/* SEARCH BAR */}
        <div className="faq-search-wrap">
          <Search size={18} className="faq-search-icon" />
          <input
            type="text"
            placeholder="Search questions by keyword (e.g. attendance, fees, ACPC, AI, placements)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* CATEGORY PILLS */}
        <div className="faq-category-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={activeCategory === cat ? "active" : ""}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ACCORDION LIST */}
        <div className="faq-accordion">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((item) => (
              <div
                key={item.id}
                className={`faq-item ${openItem === item.id ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => toggleAccordion(item.id)}
                >
                  <div>
                    <span className="faq-badge">{item.category}</span>
                    <div>{item.question}</div>
                  </div>
                  <div className="faq-icon-wrap">
                    <ChevronDown size={18} />
                  </div>
                </button>

                {openItem === item.id && (
                  <div className="faq-answer">
                    <p className="m-0">{item.answer}</p>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-5 bg-white rounded-4 border">
              <HelpCircle size={40} className="text-muted mb-2" />
              <h5 className="text-muted">No questions found matching "{searchQuery}"</h5>
            </div>
          )}
        </div>

        {/* CONTACT BANNER */}
        <div className="faq-contact-card">
          <div>
            <h3>Still have questions about CKPCET?</h3>
            <p>Our admissions desk and academic counselor are available to assist you.</p>
          </div>

          <Link to="/contact" className="faq-contact-btn">
            Contact Us <ArrowRight size={16} className="ms-1 d-inline" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default FAQ;
