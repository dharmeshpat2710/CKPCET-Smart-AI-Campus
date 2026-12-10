import { useState } from "react";
import "./Results.css";
import {
  Trophy,
  BookOpen,
  Download,
  Award,
  TrendingUp,
  Eye,
  Printer,
  X,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import { downloadMarksheet } from "../../utils/downloadHelper";
import semesterResultsData from "../../data/resultsData";

function Results() {
  const [selectedSem, setSelectedSem] = useState("Semester 5");
  const [showMarksheetModal, setShowMarksheetModal] = useState(false);

  let student = { name: "Dharmesh Patel", enrollment: "240090116038", department: "Information Technology" };
  try {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) student = { ...student, ...storedUser };
  } catch (e) {}

  const activeResult = semesterResultsData[selectedSem] || semesterResultsData["Semester 5"];

  const handleDownload = () => {
    downloadMarksheet(activeResult, {
      name: student.name,
      enrollment: student.enrollment,
      dept: student.department || "Information Technology",
    });
  };

  return (
    <div className="results-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <h1>Academic Results & GTU Grade Cards</h1>
          <p>
            {activeResult.semester} · {activeResult.department} (Gujarat Technological University)
          </p>
        </div>

        <div className="d-flex align-items-center gap-3">
          <div className="d-flex align-items-center gap-2 bg-white px-3 py-2 rounded-3 border">
            <span className="small fw-bold text-muted">Select Term:</span>
            <select
              className="form-select form-select-sm border-0 fw-bold text-primary"
              value={selectedSem}
              onChange={(e) => setSelectedSem(e.target.value)}
            >
              <option value="Semester 5">Semester 5 (Winter 2026)</option>
              <option value="Semester 4">Semester 4 (Summer 2026)</option>
              <option value="Semester 3">Semester 3 (Winter 2025)</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary rounded-pill px-4"
            onClick={() => setShowMarksheetModal(true)}
          >
            <Eye size={16} className="me-2 d-inline" /> View Marksheet
          </button>
        </div>
      </div>

      <div className="result-summary">
        <div className="summary-card">
          <Award size={35} />
          <h2>SPI / SGPA</h2>
          <h1>{activeResult.spi}</h1>
          <span className="text-muted small">Semester Performance Index</span>
        </div>

        <div className="summary-card">
          <TrendingUp size={35} />
          <h2>CPI / CGPA</h2>
          <h1>{activeResult.cpi}</h1>
          <span className="text-muted small">Cumulative Grade Point</span>
        </div>

        <div className="summary-card">
          <GraduationCap size={35} />
          <h2>Earned Credits</h2>
          <h1>{activeResult.earnedCredits} / {activeResult.totalCredits}</h1>
          <span className="text-muted small">100% Credits Cleared</span>
        </div>

        <div className="summary-card">
          <Trophy size={35} />
          <h2>Result Status</h2>
          <h1 className="text-success" style={{ fontSize: "1.5rem" }}>{activeResult.result}</h1>
          <span className="text-muted small">GTU Exam: {activeResult.examDate}</span>
        </div>
      </div>

      <div className="results-card">
        <div className="table-header">
          <div>
            <h2>Subject-wise Performance & Grade Breakdown</h2>
            <p>Gujarat Technological University (GTU) Examination Records</p>
          </div>

          <button
            type="button"
            className="download-btn border-0"
            onClick={handleDownload}
          >
            <Download size={18} />
            Download Marksheet PDF
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Subject Code</th>
                <th>Subject Title</th>
                <th>Internal (Max 30)</th>
                <th>External (Max 70)</th>
                <th>Total (Max 100)</th>
                <th>GTU Grade</th>
                <th>Grade Point</th>
                <th>Credits</th>
              </tr>
            </thead>

            <tbody>
              {activeResult.subjects.map((item) => (
                <tr key={item.code}>
                  <td><code>{item.code}</code></td>
                  <td>
                    <div className="subject-name">
                      <BookOpen size={16} className="text-primary flex-shrink-0" />
                      <strong>{item.subject}</strong>
                    </div>
                  </td>
                  <td><span className="fw-semibold">{item.internal}</span> / 30</td>
                  <td><span className="fw-semibold">{item.external}</span> / 70</td>
                  <td><strong className="text-primary">{item.total}</strong> / 100</td>
                  <td>
                    <span className="grade">{item.grade}</span>
                  </td>
                  <td><strong>{item.gradePoint} / 10</strong></td>
                  <td><span className="badge bg-light text-dark border">{item.credits}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* OFFICIAL GTU MARKSHEET MODAL */}
      {showMarksheetModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 750 }}>
            <div className="profile-modal-header">
              <h2>Official GTU Grade Card Preview</h2>
              <button className="close-btn" onClick={() => setShowMarksheetModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="p-4" id="marksheet-print-area">
              {/* College & University Header */}
              <div className="text-center pb-3 border-bottom mb-3">
                <h6 className="text-muted text-uppercase mb-1 small fw-bold">Gujarat Technological University</h6>
                <h4 className="fw-bold text-navy mb-1">C.K. Pithawala College of Engineering & Technology, Surat</h4>
                <p className="small text-muted mb-0">Grade Card — Bachelor of Engineering ({activeResult.semester})</p>
              </div>

              {/* Student Metadata Box */}
              <div className="bg-light p-3 rounded-3 mb-4 border">
                <div className="row g-2 small">
                  <div className="col-6"><strong>Student Name:</strong> {student.name}</div>
                  <div className="col-6"><strong>Enrollment No.:</strong> {student.enrollment}</div>
                  <div className="col-6"><strong>Branch / Dept:</strong> {student.department || "Information Technology"}</div>
                  <div className="col-6"><strong>Examination:</strong> {activeResult.examDate}</div>
                  <div className="col-6"><strong>SPI:</strong> <span className="text-primary fw-bold">{activeResult.spi}</span></div>
                  <div className="col-6"><strong>CPI:</strong> <span className="text-primary fw-bold">{activeResult.cpi}</span></div>
                </div>
              </div>

              {/* Marksheet Table */}
              <div className="table-responsive mb-4">
                <table className="table table-bordered table-sm text-center align-middle">
                  <thead className="table-light small">
                    <tr>
                      <th>Code</th>
                      <th className="text-start">Subject</th>
                      <th>INT (30)</th>
                      <th>EXT (70)</th>
                      <th>TOT (100)</th>
                      <th>Grade</th>
                      <th>Points</th>
                      <th>Credits</th>
                    </tr>
                  </thead>
                  <tbody className="small">
                    {activeResult.subjects.map((s) => (
                      <tr key={s.code}>
                        <td><code>{s.code}</code></td>
                        <td className="text-start"><strong>{s.subject}</strong></td>
                        <td>{s.internal}</td>
                        <td>{s.external}</td>
                        <td><strong>{s.total}</strong></td>
                        <td><span className="badge bg-primary">{s.grade}</span></td>
                        <td>{s.gradePoint}</td>
                        <td>{s.credits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                <div className="d-flex align-items-center gap-1 small text-success">
                  <ShieldCheck size={18} />
                  <span>Digitally Verified by GTU Controller of Examinations</span>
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
                      handleDownload();
                      setShowMarksheetModal(false);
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

export default Results;
