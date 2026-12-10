import "./FacultyNotices.css";
import {
  Bell,
  CalendarDays,
  AlertTriangle,
  Download,
  Search,
  Building,
  Eye,
  X,
  Printer,
  ShieldCheck,
  Megaphone,
  Sparkles,
  Award,
  GraduationCap,
} from "lucide-react";
import { useState, useEffect } from "react";
import { downloadNoticeFile } from "../../utils/downloadHelper";

const initialFacultyNotices = [
  {
    id: 1,
    refNo: "GTU/CIRC/FAC/2026/81",
    title: "NBA Tier-II Accreditation Compliance & Course File Audit",
    category: "Department",
    department: "Internal Quality Assurance Cell (IQAC)",
    date: "24 July 2026",
    priority: "High",
    isUrgent: true,
    description: "All faculty members are requested to update their Course Files for Semester 5 & 7 (including CO-PO attainment matrices, lesson plans, sample evaluated answer scripts, and continuous evaluation rubrics) by 5th August 2026 for the upcoming NBA peer committee inspection.",
  },
];

function FacultyNotices() {
  const [noticesList, setNoticesList] = useState(initialFacultyNotices);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotice, setSelectedNotice] = useState(null);

  useEffect(() => {
    fetch("http://localhost:5000/api/notices?role=faculty")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.notices)) {
          const mapped = data.notices.map((n, idx) => ({
            id: n.id || idx + 1,
            refNo: n.ref_no || n.refNo || `GTU/CIRC/FAC/2026/${100 + idx}`,
            title: n.title,
            category: n.category || "Department",
            department: n.department || "Academic Affairs",
            date: n.published_at
              ? new Date(n.published_at).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : n.date || "24 July 2026",
            priority: n.priority || "Medium",
            isUrgent: n.priority === "High" || Boolean(n.isUrgent),
            description: n.description || n.summary || n.title,
          }));
          setNoticesList(mapped);
        }
      })
      .catch((err) => console.warn("Using fallback faculty notices:", err));
  }, []);

  const categories = ["All", "Examination", "Department", "Workshop", "Library"];

  const filteredNotices = noticesList.filter((notice) => {
    const matchesCategory =
      selectedCategory === "All" || notice.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      notice.title.toLowerCase().includes(q) ||
      notice.description.toLowerCase().includes(q) ||
      notice.refNo.toLowerCase().includes(q) ||
      notice.department.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const featuredNotice = noticesList.find((n) => n.isUrgent) || noticesList[0];

  return (
    <div className="faculty-notices">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Faculty Circulars & Administrative Orders</h1>
          <span>Official notices from the Principal Office, GTU, IQAC, and Department Committees.</span>
        </div>

        <span className="badge bg-primary px-3 py-2 rounded-pill">
          <Megaphone size={14} className="me-1 d-inline" /> {noticesList.length} Active Circulars
        </span>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div className="faculty-stats-grid">
        <div className="faculty-stat-card blue">
          <div className="faculty-stat-icon">
            <Megaphone size={24} />
          </div>
          <div className="faculty-stat-info">
            <h3>{noticesList.length}</h3>
            <p>Total Circulars</p>
          </div>
        </div>

        <div className="faculty-stat-card red">
          <div className="faculty-stat-icon">
            <AlertTriangle size={24} />
          </div>
          <div className="faculty-stat-info">
            <h3>{noticesList.filter((n) => n.priority === "High").length}</h3>
            <p>High Priority</p>
          </div>
        </div>

        <div className="faculty-stat-card green">
          <div className="faculty-stat-icon">
            <GraduationCap size={24} />
          </div>
          <div className="faculty-stat-info">
            <h3>{noticesList.filter((n) => n.category === "Examination").length}</h3>
            <p>GTU Exam Orders</p>
          </div>
        </div>

        <div className="faculty-stat-card purple">
          <div className="faculty-stat-icon">
            <Award size={24} />
          </div>
          <div className="faculty-stat-info">
            <h3>1</h3>
            <p>NBA Audit Orders</p>
          </div>
        </div>
      </div>

      {/* FEATURED URGENT ORDER BANNER */}
      {featuredNotice && (
        <div className="faculty-urgent-banner">
          <div className="faculty-urgent-left">
            <span className="faculty-urgent-badge">
              <AlertTriangle size={13} /> Action Required
            </span>
            <h3>{featuredNotice.title}</h3>
            <p>{featuredNotice.description}</p>
          </div>

          <div className="faculty-urgent-actions">
            <button
              type="button"
              className="faculty-banner-view-btn"
              onClick={() => setSelectedNotice(featuredNotice)}
            >
              <Eye size={15} /> View Order
            </button>

            <button
              type="button"
              className="faculty-banner-dl-btn"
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

      {/* TOOLBAR (SEARCH + FILTER PILLS) */}
      <div className="faculty-toolbar-wrap">
        <div className="row g-3 align-items-center">
          <div className="col-lg-6">
            <div className="faculty-search-input-box">
              <Search size={18} className="text-muted flex-shrink-0" />
              <input
                type="text"
                placeholder="Search circulars by keyword, GTU dispatch code, department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="col-lg-6">
            <div className="faculty-category-pills justify-content-lg-end">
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

      {/* NOTICES LIST */}
      <div className="faculty-notices-grid-modern">
        {filteredNotices.map((notice) => (
          <div
            key={notice.id}
            className={`faculty-card-modern ${notice.isUrgent ? "urgent-card" : ""}`}
          >
            <div>
              <div className="faculty-card-top-row">
                <span className={`faculty-tag-pill tag-${notice.category.toLowerCase()}`}>
                  {notice.category}
                </span>

                <span className={`priority-pill ${notice.priority.toLowerCase()}`}>
                  <AlertTriangle size={12} /> {notice.priority}
                </span>
              </div>

              <span className="faculty-dispatch-ref">REF: {notice.refNo}</span>
              <h2>{notice.title}</h2>
              <p>{notice.description}</p>
            </div>

            <div>
              <div className="faculty-card-meta-row">
                <span className="faculty-meta-point">
                  <Building size={14} className="text-primary" />
                  <strong>{notice.department}</strong>
                </span>

                <span className="faculty-meta-point">
                  <CalendarDays size={14} className="text-muted" />
                  {notice.date}
                </span>
              </div>

              <div className="faculty-card-action-btns">
                <button
                  type="button"
                  className="btn-faculty-view-order"
                  onClick={() => setSelectedNotice(notice)}
                >
                  <Eye size={15} /> View Circular
                </button>

                <button
                  type="button"
                  className="btn-faculty-dl-order"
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
        ))}
      </div>

      {/* CIRCULAR DETAILS MODAL */}
      {selectedNotice && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="circular-modal-card" style={{ maxWidth: 700, width: "92%" }}>
            <div className="d-flex justify-content-between align-items-center px-4 pt-3">
              <span className="badge bg-light text-dark border">Official Administrative Order</span>
              <button
                className="btn btn-sm btn-outline-secondary rounded-circle"
                onClick={() => setSelectedNotice(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="circular-letterhead">
              <h6>Gujarat Technological University · GTU Code 009</h6>
              <h3>C.K. Pithawala College of Engineering & Technology</h3>
              <p>Dumas Road, Surat – 395007, Gujarat</p>
            </div>

            <div className="circular-body p-4">
              <div className="bg-light p-3 rounded-3 border mb-3 small">
                <div className="row g-2">
                  <div className="col-6"><strong>Dispatch Ref:</strong> <code>{selectedNotice.refNo}</code></div>
                  <div className="col-6"><strong>Issued By:</strong> {selectedNotice.department}</div>
                  <div className="col-6"><strong>Date:</strong> {selectedNotice.date}</div>
                  <div className="col-6"><strong>Priority:</strong> {selectedNotice.priority}</div>
                </div>
              </div>

              <h4 className="fw-bold text-navy mb-3" style={{ fontSize: "1.15rem" }}>
                {selectedNotice.title}
              </h4>
              <p className="text-secondary leading-relaxed mb-4">{selectedNotice.description}</p>

              <div className="d-flex justify-content-between align-items-center pt-3 border-top">
                <div className="small text-success fw-bold d-flex align-items-center gap-1">
                  <ShieldCheck size={16} /> Official Administrative Circulation
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => window.print()}
                  >
                    <Printer size={14} className="me-1 d-inline" /> Print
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
                    <Download size={14} className="me-1 d-inline" /> Download PDF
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

export default FacultyNotices;
