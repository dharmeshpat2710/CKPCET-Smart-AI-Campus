import { useState, useEffect, useCallback, useRef, useId } from "react";
import { useNavigate } from "react-router-dom";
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
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadMarksheet } from "../../utils/downloadHelper";
import "./Results.css";

function Results() {
  const navigate = useNavigate();
  const marksheetDialogRef = useRef(null);
  const modalTitleId = useId();
  const termSelectId = useId();

  const [resultsMeta, setResultsMeta] = useState(null);
  const [selectedSem, setSelectedSem] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMarksheetModal, setShowMarksheetModal] = useState(false);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchResults = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/results`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load exam results.");
      }

      const terms = Array.isArray(data.terms) ? data.terms : [];
      setResultsMeta(data);
      if (terms.length > 0) {
        setSelectedSem((prev) =>
          terms.some((t) => t.semester === prev) ? prev : terms[0].semester
        );
      }
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setResultsMeta(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  useEffect(() => {
    const dialog = marksheetDialogRef.current;
    if (!dialog) return;
    if (showMarksheetModal && !dialog.open) {
      dialog.showModal();
    } else if (!showMarksheetModal && dialog.open) {
      dialog.close();
    }
  }, [showMarksheetModal]);

  if (loading) {
    return (
      <div className="sp-page sres-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading exam results</h2>
          <p>Retrieving your semester grade cards and subject marks...</p>
        </div>
      </div>
    );
  }

  if (error || !resultsMeta) {
    return (
      <div className="sp-page sres-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not load results</h2>
          <p>{error || "Exam results are currently unavailable."}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={fetchResults}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const terms = Array.isArray(resultsMeta.terms) ? resultsMeta.terms : [];
  if (terms.length === 0) {
    return (
      <div className="sp-page sres-page">
        <header className="sp-header">
          <div>
            <p className="sp-kicker">EXAMINATION RECORDS</p>
            <h1>Academic Results</h1>
            <p className="sp-subtitle">{resultsMeta.department}</p>
          </div>
        </header>
        <div className="sp-state">
          <GraduationCap size={32} className="sp-state-icon--muted" />
          <h2>No results published yet</h2>
          <p>No semester examination records were found for your enrollment.</p>
        </div>
      </div>
    );
  }

  const activeResult =
    terms.find((t) => t.semester === selectedSem) || terms[0];
  const subjects = Array.isArray(activeResult.subjects)
    ? activeResult.subjects
    : [];
  const totalCredits = subjects.reduce(
    (sum, s) => sum + (Number(s.credits) || 0),
    0
  );
  const earnedCredits = subjects
    .filter((s) => s.grade !== "FF")
    .reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  const creditsPct =
    totalCredits > 0 ? Math.round((earnedCredits / totalCredits) * 100) : 0;

  const handleDownload = () => {
    downloadMarksheet(
      { ...activeResult, earnedCredits, totalCredits },
      {
        name: resultsMeta.studentName || "",
        enrollment: resultsMeta.enrollment || "",
        dept: resultsMeta.department || activeResult.department || "",
      }
    );
  };

  return (
    <div className="sp-page sres-page">
      <header className="sp-header sres-no-print">
        <div>
          <p className="sp-kicker">EXAMINATION RECORDS · UNOFFICIAL COPY</p>
          <h1>Academic Results &amp; Grade Cards</h1>
          <p className="sp-subtitle">
            {activeResult.semester} · {resultsMeta.department}
          </p>
        </div>

        <div className="sres-header-controls">
          <div className="sres-term-picker">
            <label htmlFor={termSelectId}>Select Term:</label>
            <select
              id={termSelectId}
              value={activeResult.semester}
              onChange={(e) => setSelectedSem(e.target.value)}
            >
              {terms.map((t) => (
                <option key={t.semester} value={t.semester}>
                  {t.semester} ({t.examDate})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={() => setShowMarksheetModal(true)}
          >
            <Eye size={17} />
            View Marksheet
          </button>
        </div>
      </header>

      <section className="sres-summary-grid sres-no-print">
        <article className="sp-card sres-summary-card">
          <Award size={32} aria-hidden="true" />
          <h3>SPI / SGPA</h3>
          <p className="sres-summary-val">{activeResult.spi}</p>
          <span>Semester Performance Index</span>
        </article>

        <article className="sp-card sres-summary-card">
          <TrendingUp size={32} aria-hidden="true" />
          <h3>CPI / CGPA</h3>
          <p className="sres-summary-val">{activeResult.cpi}</p>
          <span>Cumulative Grade Point</span>
        </article>

        <article className="sp-card sres-summary-card">
          <GraduationCap size={32} aria-hidden="true" />
          <h3>Earned Credits</h3>
          <p className="sres-summary-val">
            {earnedCredits} / {totalCredits}
          </p>
          <span>{creditsPct}% Credits Cleared</span>
        </article>

        <article className="sp-card sres-summary-card">
          <Trophy size={32} aria-hidden="true" />
          <h3>Result Status</h3>
          <p className="sres-summary-val sres-status-val">
            {activeResult.result}
          </p>
          <span>Session: {activeResult.examDate}</span>
        </article>
      </section>

      <section className="sp-card sres-table-card sres-no-print">
        <div className="sres-table-header">
          <div>
            <h2>Subject-wise Performance Breakdown</h2>
            <p>Unofficial Copy — Student Portal Reference</p>
          </div>

          <button
            type="button"
            className="sp-btn sp-btn--secondary"
            onClick={handleDownload}
          >
            <Download size={17} />
            Download Unofficial Marksheet
          </button>
        </div>

        <div className="sp-table-wrap">
          <table className="sp-table">
            <thead>
              <tr>
                <th className="sp-table-th">Subject Code</th>
                <th className="sp-table-th">Subject Title</th>
                <th className="sp-table-th">Internal (30)</th>
                <th className="sp-table-th">External (70)</th>
                <th className="sp-table-th">Total (100)</th>
                <th className="sp-table-th">Grade</th>
                <th className="sp-table-th">Points</th>
                <th className="sp-table-th">Credits</th>
              </tr>
            </thead>

            <tbody>
              {subjects.map((item) => (
                <tr className="sp-table-tr" key={item.code}>
                  <td className="sp-table-td">
                    <code>{item.code}</code>
                  </td>
                  <td className="sp-table-td">
                    <div className="sres-subject-cell">
                      <BookOpen size={16} aria-hidden="true" />
                      <strong>{item.subject}</strong>
                    </div>
                  </td>
                  <td className="sp-table-td">{item.internal} / 30</td>
                  <td className="sp-table-td">{item.external} / 70</td>
                  <td className="sp-table-td">
                    <strong>{item.total}</strong> / 100
                  </td>
                  <td className="sp-table-td">
                    <span className="sres-grade-pill">{item.grade}</span>
                  </td>
                  <td className="sp-table-td">
                    <strong>{item.gradePoint} / 10</strong>
                  </td>
                  <td className="sp-table-td">
                    <span className="sres-credit-pill">{item.credits}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Unofficial Marksheet Preview Dialog */}
      <dialog
        ref={marksheetDialogRef}
        className="sres-dialog"
        aria-labelledby={modalTitleId}
        onCancel={(e) => {
          e.preventDefault();
          setShowMarksheetModal(false);
        }}
      >
        <div className="sres-dialog-inner">
          <div className="sres-dialog-header sres-no-print">
            <h1 id={modalTitleId}>Grade Card Preview (Unofficial Copy)</h1>
            <button
              type="button"
              className="sres-close-btn"
              aria-label="Close marksheet preview"
              onClick={() => setShowMarksheetModal(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="sres-print-area">
            <div className="sres-sheet-header">
              <p className="sres-sheet-uni">
                Gujarat Technological University — Academic Reference
              </p>
              <h2>
                C.K. Pithawala College of Engineering &amp; Technology, Surat
              </h2>
              <p className="sres-sheet-sub">
                Grade Card — Bachelor of Engineering ({activeResult.semester})
              </p>
              <span className="sres-unofficial-badge">Unofficial Copy</span>
            </div>

            <div className="sres-sheet-meta">
              <div>
                <strong>Student Name:</strong> {resultsMeta.studentName}
              </div>
              <div>
                <strong>Enrollment No.:</strong> {resultsMeta.enrollment}
              </div>
              <div>
                <strong>Department:</strong> {resultsMeta.department}
              </div>
              <div>
                <strong>Examination:</strong> {activeResult.examDate}
              </div>
              <div>
                <strong>SPI:</strong>{" "}
                <span className="sres-meta-highlight">{activeResult.spi}</span>
              </div>
              <div>
                <strong>CPI:</strong>{" "}
                <span className="sres-meta-highlight">{activeResult.cpi}</span>
              </div>
              <div>
                <strong>Earned Credits:</strong> {earnedCredits} /{" "}
                {totalCredits} ({creditsPct}%)
              </div>
              <div>
                <strong>Result:</strong> {activeResult.result}
              </div>
            </div>

            <div className="sp-table-wrap">
              <table className="sp-table sres-sheet-table">
                <thead>
                  <tr>
                    <th className="sp-table-th">Code</th>
                    <th className="sp-table-th">Subject</th>
                    <th className="sp-table-th">INT (30)</th>
                    <th className="sp-table-th">EXT (70)</th>
                    <th className="sp-table-th">TOT (100)</th>
                    <th className="sp-table-th">Grade</th>
                    <th className="sp-table-th">Points</th>
                    <th className="sp-table-th">Credits</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s) => (
                    <tr className="sp-table-tr" key={s.code}>
                      <td className="sp-table-td">
                        <code>{s.code}</code>
                      </td>
                      <td className="sp-table-td">
                        <strong>{s.subject}</strong>
                      </td>
                      <td className="sp-table-td">{s.internal}</td>
                      <td className="sp-table-td">{s.external}</td>
                      <td className="sp-table-td">
                        <strong>{s.total}</strong>
                      </td>
                      <td className="sp-table-td">
                        <span className="sres-grade-pill">{s.grade}</span>
                      </td>
                      <td className="sp-table-td">{s.gradePoint}</td>
                      <td className="sp-table-td">{s.credits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sres-sheet-footer">
              <span>
                Unofficial Copy · Generated from Student Portal for academic
                reference only.
              </span>
            </div>
          </div>

          <div className="sres-dialog-actions sres-no-print">
            <button
              type="button"
              className="sp-btn sp-btn--ghost"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Print Marksheet
            </button>
            <button
              type="button"
              className="sp-btn sp-btn--primary"
              onClick={handleDownload}
            >
              <Download size={16} />
              Download Unofficial Copy
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export default Results;
