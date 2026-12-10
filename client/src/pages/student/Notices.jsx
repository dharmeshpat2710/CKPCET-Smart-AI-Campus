import { useState, useEffect } from "react";
import "./Notices.css";
import {
  Bell,
  CalendarDays,
  Download,
  Megaphone,
  AlertCircle,
  FileText,
  Search,
  Building,
  Eye,
  X,
  Star,
  Printer,
  ShieldCheck,
  Sparkles,
  Award,
  GraduationCap,
  Pin,
} from "lucide-react";
import { downloadNoticeFile } from "../../utils/downloadHelper";

const initialNotices = [
  {
    id: 1,
    refNo: "GTU/EXAM/W26/4102",
    title: "GTU Mid-Semester Examination Schedule & Guidelines Released",
    description: "The Gujarat Technological University (GTU) mid-semester theoretical and practical examinations for B.E. Semester 5 (Information Technology) will commence from 20th August 2026. Hall tickets and seating allotments will be distributed through the IT department coordinator.",
    category: "Examination",
    department: "Information Technology",
    date: "20 July 2026",
    deadline: "Starts 20 Aug 2026",
    priority: "High",
    isImportant: true,
    isUrgent: true,
    isStarred: true,
  },
  {
    id: 2,
    refNo: "CKPCET/ACC/2026/089",
    title: "Semester 5 Tuition Fee Payment Deadline Extended",
    description: "Students who have not yet completed their Semester 5 tuition fee payment are notified that the last date without late penalty is extended till 10th August 2026. Payments can be completed online via the student portal with instant digitized receipts.",
    category: "Fees",
    department: "Accounts & Finance",
    date: "18 July 2026",
    deadline: "Due 10 Aug 2026",
    priority: "Medium",
    isImportant: false,
    isUrgent: false,
    isStarred: false,
  },
  {
    id: 3,
    refNo: "CKPCET/IT/WS/2026/14",
    title: "3-Day Hands-on Workshop: Full-Stack Web & Gemini AI Integration",
    description: "Hands-on technical workshop on React 19, Node.js REST APIs, and Gemini AI SDK integration organized jointly by the IT and Computer Engineering departments. Hands-on certificates will be awarded.",
    category: "Department",
    department: "Information Technology",
    date: "15 July 2026",
    deadline: "Reg. Closes 12 Aug",
    priority: "Medium",
    isImportant: false,
    isUrgent: false,
    isStarred: false,
  },
  {
    id: 4,
    refNo: "CKPCET/TNP/2026/054",
    title: "TCS & Infosys Campus Placement Drive 2026 (Batch 2027)",
    description: "Pre-placement training and recruitment orientation for eligible B.E. Semester 5 & 7 students (Min 6.5 CPI with zero active backlogs). Mandatory technical aptitude and coding simulation on Saturday in Computer Lab 2.",
    category: "Placement",
    department: "Training & Placement Cell",
    date: "12 July 2026",
    deadline: "Drive Date: 22 Jul",
    priority: "High",
    isImportant: true,
    isUrgent: false,
    isStarred: true,
  },
  {
    id: 5,
    refNo: "CKPCET/LIB/2026/021",
    title: "Central Digital Library Extended Reading Room Timings",
    description: "To assist students preparing for upcoming mid-semester examinations, the central library and digital resource reading hall will remain open until 9:00 PM on all working days including Saturdays with high-speed Wi-Fi.",
    category: "General",
    department: "Central Library",
    date: "08 July 2026",
    deadline: "Active Till Exams",
    priority: "Low",
    isImportant: false,
    isUrgent: false,
    isStarred: false,
  },
  {
    id: 6,
    refNo: "GTU/SCH/2026/911",
    title: "Government Scholarship (MYSY & Digital Gujarat) Portal Open",
    description: "Eligible engineering students (SEBC, SC, ST, EWS, and MYSY applicants) must submit their verified scholarship renewal and fresh applications before 31st August 2026 along with income certificates.",
    category: "Fees",
    department: "Student Welfare Cell",
    date: "05 July 2026",
    deadline: "Last Date: 31 Aug",
    priority: "Medium",
    isImportant: false,
    isUrgent: false,
    isStarred: false,
  },
];

function Notices() {
  const [notices, setNotices] = useState(initialNotices);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotice, setSelectedNotice] = useState(null);

  useEffect(() => {
    fetch("http://localhost:5000/api/notices?role=student")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.notices)) {
          const normalized = data.notices.map((n, idx) => ({
            id: n.noticeId || n.id || idx + 1,
            title: n.title,
            category: n.category || "General",
            department: n.department || "General Administration",
            date: n.date || "August 2026",
            refNo: n.refNo || `GTU/CIRC/2026/${4000 + idx}`,
            description: n.description,
            isImportant: n.priority === "High",
            isUrgent: Boolean(n.isUrgent),
            isStarred: false,
          }));
          setNotices(normalized);
        }
      })
      .catch((err) => console.warn("Using fallback student notices:", err));
  }, []);

  const categories = [
    "All",
    "Examination",
    "Department",
    "Placement",
    "Fees",
    "General",
    "⭐ Bookmarked",
  ];

  const handleToggleStar = (e, id) => {
    e.stopPropagation();
    setNotices((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isStarred: !n.isStarred } : n))
    );
  };

  const filteredNotices = notices.filter((notice) => {
    const matchesCategory =
      selectedCategory === "All"
        ? true
        : selectedCategory === "⭐ Bookmarked"
        ? notice.isStarred
        : notice.category.toLowerCase() === selectedCategory.toLowerCase();

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      notice.title.toLowerCase().includes(q) ||
      notice.description.toLowerCase().includes(q) ||
      notice.refNo.toLowerCase().includes(q) ||
      notice.department.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const featuredNotice = notices.find((n) => n.isUrgent) || notices[0];

  return (
    <div className="notices-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">STUDENT PORTAL</p>
          <h1>Official Circulars & Notice Bulletin</h1>
          <p>Verified notifications from CKPCET and Gujarat Technological University (GTU).</p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-primary px-3 py-2 rounded-pill">
            <Megaphone size={14} className="me-1 d-inline" /> {notices.length} Active Circulars
          </span>
        </div>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div className="notice-stats-grid">
        <div className="notice-stat-card blue">
          <div className="notice-stat-icon">
            <Megaphone size={24} />
          </div>
          <div className="notice-stat-info">
            <h3>{notices.length}</h3>
            <p>Total Circulars</p>
          </div>
        </div>

        <div className="notice-stat-card red">
          <div className="notice-stat-icon">
            <AlertCircle size={24} />
          </div>
          <div className="notice-stat-info">
            <h3>{notices.filter((n) => n.priority === "High").length}</h3>
            <p>Urgent / Priority</p>
          </div>
        </div>

        <div className="notice-stat-card green">
          <div className="notice-stat-icon">
            <GraduationCap size={24} />
          </div>
          <div className="notice-stat-info">
            <h3>{notices.filter((n) => n.category === "Examination").length}</h3>
            <p>GTU Exam Notices</p>
          </div>
        </div>

        <div className="notice-stat-card purple">
          <div className="notice-stat-icon">
            <Star size={24} />
          </div>
          <div className="notice-stat-info">
            <h3>{notices.filter((n) => n.isStarred).length}</h3>
            <p>Bookmarked</p>
          </div>
        </div>
      </div>

      {/* FEATURED URGENT NOTICE BANNER */}
      {featuredNotice && (
        <div className="featured-notice-banner">
          <div className="featured-notice-left">
            <div className="featured-notice-icon-box">
              <span className="featured-pulse-badge">
                <AlertCircle size={13} /> URGENT NOTICE
              </span>
              <h3>{featuredNotice.title}</h3>
              <p>{featuredNotice.description}</p>
            </div>
          </div>

          <div className="featured-notice-actions">
            <button
              type="button"
              className="featured-view-btn"
              onClick={() => setSelectedNotice(featuredNotice)}
            >
              <Eye size={15} /> View Circular
            </button>

            <button
              type="button"
              className="featured-download-btn"
              onClick={() =>
                downloadNoticeFile(
                  featuredNotice.title,
                  featuredNotice.category,
                  featuredNotice.description
                )
              }
            >
              <Download size={15} /> Download PDF
            </button>
          </div>
        </div>
      )}

      {/* SEARCH AND CATEGORY FILTER TOOLBAR */}
      <div className="notice-toolbar">
        <div className="row g-3 align-items-center">
          <div className="col-lg-6">
            <div className="notice-search-box">
              <Search size={18} className="text-muted flex-shrink-0" />
              <input
                type="text"
                placeholder="Search circulars by keyword, GTU ref code, department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="col-lg-6">
            <div className="notice-filter-pills justify-content-lg-end">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={selectedCategory === cat ? "active" : ""}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* NOTICES LIST GRID */}
      <div className="notices-grid-modern">
        {filteredNotices.length > 0 ? (
          filteredNotices.map((notice) => (
            <div
              key={notice.id}
              className={`modern-notice-card ${notice.isUrgent ? "urgent" : ""} ${
                notice.isStarred ? "starred" : ""
              }`}
            >
              <div>
                <div className="notice-card-top">
                  <span
                    className={`notice-category-badge badge-${notice.category.toLowerCase()}`}
                  >
                    {notice.category}
                  </span>

                  <button
                    type="button"
                    className={`notice-star-btn ${notice.isStarred ? "active" : ""}`}
                    onClick={(e) => handleToggleStar(e, notice.id)}
                    title={notice.isStarred ? "Remove Bookmark" : "Bookmark Notice"}
                  >
                    <Star
                      size={18}
                      fill={notice.isStarred ? "#f59e0b" : "none"}
                    />
                  </button>
                </div>

                <span className="notice-ref-code">REF: {notice.refNo}</span>
                <h2>{notice.title}</h2>
                <p>{notice.description}</p>
              </div>

              <div>
                <div className="notice-card-meta">
                  <span className="notice-meta-item">
                    <Building size={14} className="text-primary" />
                    <strong>{notice.department}</strong>
                  </span>

                  <span className="notice-meta-item">
                    <CalendarDays size={14} className="text-muted" />
                    {notice.date}
                  </span>
                </div>

                <div className="notice-card-actions">
                  <button
                    type="button"
                    className="btn-view-notice"
                    onClick={() => setSelectedNotice(notice)}
                  >
                    <Eye size={15} /> Read Circular
                  </button>

                  <button
                    type="button"
                    className="btn-download-notice"
                    onClick={() =>
                      downloadNoticeFile(
                        notice.title,
                        notice.category,
                        notice.description
                      )
                    }
                    title="Download Official PDF"
                  >
                    <Download size={15} /> PDF
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-5 bg-white rounded-4 border w-100" style={{ gridColumn: "1 / -1" }}>
            <Bell size={42} className="text-muted mb-2" />
            <h4 className="text-muted fw-bold">No notices match your filter</h4>
            <p className="text-secondary small">Try selecting another category or clearing your search term.</p>
          </div>
        )}
      </div>

      {/* OFFICIAL GTU / CKPCET CIRCULAR MODAL */}
      {selectedNotice && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="circular-modal-card">
            {/* Modal Header & Close Button */}
            <div className="d-flex justify-content-between align-items-center px-4 pt-3">
              <span className="badge bg-light text-dark border">
                Official Campus Bulletin
              </span>
              <button
                className="btn btn-sm btn-outline-secondary rounded-circle"
                onClick={() => setSelectedNotice(null)}
              >
                <X size={18} />
              </button>
            </div>

            {/* University & College Letterhead */}
            <div className="circular-letterhead">
              <h6>Gujarat Technological University (GTU Code: 009)</h6>
              <h3>C.K. Pithawala College of Engineering & Technology, Surat</h3>
              <p>Dumas Road, Opposite Surat Airport, Surat – 395007, Gujarat</p>
            </div>

            {/* Circular Body */}
            <div className="circular-body">
              <div className="circular-meta-grid">
                <div><strong>Ref Number:</strong> <code>{selectedNotice.refNo}</code></div>
                <div><strong>Category:</strong> {selectedNotice.category}</div>
                <div><strong>Issuing Authority:</strong> {selectedNotice.department}</div>
                <div><strong>Date of Dispatch:</strong> {selectedNotice.date}</div>
              </div>

              <h4 className="fw-bold text-navy mb-3" style={{ fontSize: "1.15rem" }}>
                {selectedNotice.title}
              </h4>

              <div className="circular-content-text">
                <p>{selectedNotice.description}</p>
                <p>
                  All concerned students, faculty advisors, and departmental heads are requested to take note of the deadlines and adhere strictly to the schedule. For any clarifications, contact the department coordinator during college working hours.
                </p>
              </div>

              <div className="circular-auth-box">
                <div>
                  <div className="circular-seal-badge">
                    <ShieldCheck size={16} /> Digitally Authorized Bulletin
                  </div>
                  <div className="small text-muted mt-1">CKPCET Administrative Desk</div>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => window.print()}
                  >
                    <Printer size={15} className="me-1 d-inline" /> Print
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      downloadNoticeFile(
                        selectedNotice.title,
                        selectedNotice.category,
                        selectedNotice.description
                      );
                      setSelectedNotice(null);
                    }}
                  >
                    <Download size={15} className="me-1 d-inline" /> Download PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Notices;
