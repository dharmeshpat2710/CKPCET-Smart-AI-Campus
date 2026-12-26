import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  Search,
  Download,
  Plus,
  Pencil,
  Ban,
  CheckCircle2,
  X,
  AlertCircle,
  RefreshCw,
  History,
  Trash2,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminResults.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function computePreviewGradePoint(marks, maxMarks) {
  const m = Number(marks);
  const mx = Number(maxMarks);
  if (!Number.isFinite(m) || !Number.isFinite(mx) || mx <= 0 || m < 0) {
    return { grade: "—", gp: 0, valid: false };
  }
  const pct = (m / mx) * 100;
  if (pct >= 85) return { grade: "AA", gp: 10, valid: true };
  if (pct >= 75) return { grade: "AB", gp: 9, valid: true };
  if (pct >= 65) return { grade: "BB", gp: 8, valid: true };
  if (pct >= 55) return { grade: "BC", gp: 7, valid: true };
  if (pct >= 45) return { grade: "CC", gp: 6, valid: true };
  if (pct >= 40) return { grade: "CD", gp: 5, valid: true };
  return { grade: "FF", gp: 0, valid: true };
}

function formatTimestamp(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AdminResults() {
  const navigate = useNavigate();

  const [resultsList, setResultsList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [coursesCatalog, setCoursesCatalog] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [summary, setSummary] = useState({
    totalDeclared: 0,
    activeDeclared: 0,
    passPct: null,
    avgCpi: null,
    distinctionCount: 0,
    atktCount: 0,
    cancelledCount: 0,
  });

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });
  const [showAuditLog, setShowAuditLog] = useState(false);

  // Subject-marks modal (SPI/CPI/Status are calculated by server)
  const [showModal, setShowModal] = useState(false);
  const [editingResult, setEditingResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    enrollment: "",
    semester: 5,
    examSession: "Summer 2026",
    reason: "",
    subjects: [],
  });
  const [extraCourseCode, setExtraCourseCode] = useState("");

  // Cancel result modal (never permanent delete)
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const fetchResults = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/results`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch exam results.");
      }

      setResultsList(Array.isArray(data.results) ? data.results : []);
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setStudentOptions(Array.isArray(data.studentOptions) ? data.studentOptions : []);
      setCoursesCatalog(Array.isArray(data.courses) ? data.courses : []);
      setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.message || "Failed to connect to exam results API.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showModal && !saving) setShowModal(false);
        if (cancelTarget && !cancelling) setCancelTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving, cancelTarget, cancelling]);

  const buildDefaultSubjectsForStudent = useCallback(
    (enrollment, existingSubjects = []) => {
      if (Array.isArray(existingSubjects) && existingSubjects.length > 0) {
        return existingSubjects.map((s) => ({
          courseCode: s.courseCode,
          courseName: s.courseName,
          credits: Number(s.credits) || 4,
          marks: String(s.marks ?? ""),
          maxMarks: String(s.maxMarks ?? 100),
        }));
      }

      const stu = studentOptions.find((s) => s.enrollment === enrollment);
      const semNum = stu ? Number(stu.semester) : 5;
      const deptName = stu ? stu.department : "";

      let matching = coursesCatalog.filter(
        (c) => Number(c.semester) === semNum && (!deptName || c.department === deptName)
      );
      if (matching.length === 0) {
        matching = coursesCatalog.filter((c) => Number(c.semester) === semNum);
      }
      if (matching.length === 0) {
        matching = coursesCatalog.slice(0, 5);
      }

      return matching.slice(0, 6).map((c) => ({
        courseCode: c.code,
        courseName: c.name,
        credits: Number(c.credits) || 4,
        marks: "",
        maxMarks: "100",
      }));
    },
    [coursesCatalog, studentOptions]
  );

  const openPublishModal = () => {
    const firstStu = studentOptions[0] || null;
    const enr = firstStu ? firstStu.enrollment : "";
    const existing = resultsList.find((r) => r.enrollment === enr);
    setEditingResult(null);
    setModalError("");
    setExtraCourseCode("");
    setFormData({
      enrollment: enr,
      semester: firstStu ? firstStu.semester : 5,
      examSession: existing?.examSession || "Summer 2026",
      reason: "",
      subjects: buildDefaultSubjectsForStudent(enr, existing?.subjects || []),
    });
    setShowModal(true);
  };

  const openCorrectModal = (row) => {
    setEditingResult(row);
    setModalError("");
    setExtraCourseCode("");
    setFormData({
      enrollment: row.enrollment,
      semester: row.semester || 5,
      examSession: row.examSession || "Summer 2026",
      reason: "",
      subjects: buildDefaultSubjectsForStudent(row.enrollment, row.subjects || []),
    });
    setShowModal(true);
  };

  const handleStudentChange = (enr) => {
    const stu = studentOptions.find((s) => s.enrollment === enr);
    const existing = resultsList.find((r) => r.enrollment === enr);
    setFormData((prev) => ({
      ...prev,
      enrollment: enr,
      semester: stu ? stu.semester : prev.semester,
      examSession: existing?.examSession || prev.examSession,
      subjects: buildDefaultSubjectsForStudent(enr, existing?.subjects || []),
    }));
  };

  const handleSubjectMarkChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub, i) =>
        i === index ? { ...sub, [field]: value } : sub
      ),
    }));
  };

  const handleAddSubjectRow = () => {
    if (!extraCourseCode) return;
    if (formData.subjects.some((s) => s.courseCode === extraCourseCode)) return;
    const courseObj = coursesCatalog.find((c) => c.code === extraCourseCode);
    if (!courseObj) return;
    setFormData((prev) => ({
      ...prev,
      subjects: [
        ...prev.subjects,
        {
          courseCode: courseObj.code,
          courseName: courseObj.name,
          credits: Number(courseObj.credits) || 4,
          marks: "",
          maxMarks: "100",
        },
      ],
    }));
    setExtraCourseCode("");
  };

  const handleRemoveSubjectRow = (index) => {
    setFormData((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((_, i) => i !== index),
    }));
  };

  const previewMetrics = useMemo(() => {
    let totalCredits = 0;
    let earnedCredits = 0;
    let weightedGp = 0;
    let hasFailure = false;
    let validCount = 0;

    for (const s of formData.subjects) {
      if (s.marks === "" || s.marks === null || s.marks === undefined) continue;
      const g = computePreviewGradePoint(s.marks, s.maxMarks);
      if (!g.valid) continue;
      const cr = Number(s.credits) || 4;
      validCount += 1;
      totalCredits += cr;
      if (g.gp > 0) earnedCredits += cr;
      else hasFailure = true;
      weightedGp += g.gp * cr;
    }

    if (validCount === 0 || totalCredits === 0) {
      return { spi: "—", credits: "0 / 0", status: "Enter subject marks" };
    }
    const spi = Number((weightedGp / totalCredits).toFixed(2));
    const status = hasFailure
      ? "ATKT"
      : spi >= 8.5
      ? "Distinction"
      : spi >= 7.0
      ? "First Class"
      : spi >= 4.0
      ? "Pass"
      : "ATKT";
    return {
      spi: spi.toFixed(2),
      credits: `${earnedCredits} / ${totalCredits}`,
      status,
    };
  }, [formData.subjects]);

  const handleSaveMarks = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.enrollment) {
      setModalError("Please select an existing student.");
      return;
    }

    const filledSubjects = formData.subjects.filter(
      (s) => String(s.marks).trim() !== ""
    );
    if (filledSubjects.length === 0) {
      setModalError("Please enter marks for at least one subject.");
      return;
    }

    for (const s of filledSubjects) {
      const m = Number(s.marks);
      const mx = Number(s.maxMarks);
      if (!Number.isFinite(m) || !Number.isFinite(mx) || mx <= 0 || m < 0 || m > mx) {
        setModalError(
          `Marks for ${s.courseName} (${s.courseCode}) must be between 0 and ${s.maxMarks}.`
        );
        return;
      }
    }

    setSaving(true);
    setModalError("");
    try {
      const targetUrl = editingResult
        ? `${API_BASE_URL}/admin/results/${encodeURIComponent(formData.enrollment)}/correct`
        : `${API_BASE_URL}/admin/results`;

      const res = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enrollment: formData.enrollment,
          semester: Number(formData.semester) || 5,
          examSession: formData.examSession,
          reason: formData.reason.trim(),
          subjects: filledSubjects.map((s) => ({
            courseCode: s.courseCode,
            marks: Number(s.marks),
            maxMarks: Number(s.maxMarks),
          })),
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to save subject marks and compute result.");
      }

      setShowModal(false);
      setStatusBanner({
        type: "success",
        text: data.message || `Grade result calculated and saved for ${formData.enrollment}.`,
      });
      await fetchResults();
    } catch (err) {
      setModalError(err.message || "Error saving exam result.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCancelResult = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!cancelReason.trim()) {
      setCancelError("Please enter a reason for cancelling this result record.");
      return;
    }

    setCancelling(true);
    setCancelError("");
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/results/${encodeURIComponent(cancelTarget.enrollment)}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            semester: cancelTarget.semester,
            reason: cancelReason.trim(),
          }),
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to cancel result record.");
      }

      setCancelTarget(null);
      setCancelReason("");
      setStatusBanner({ type: "success", text: data.message });
      await fetchResults();
    } catch (err) {
      setCancelError(err.message || "Failed to cancel result record.");
    } finally {
      setCancelling(false);
    }
  };

  const filteredResults = resultsList.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.enrollment.toLowerCase().includes(q);
    const matchesDept = deptFilter === "All" || r.department === deptFilter;
    const matchesStatus = statusFilter === "All" || r.status === statusFilter;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleDownloadReport = () => {
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>CKPCET Examination Results Summary Report</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; }
    h1 { color: #0b3c7a; margin: 0 0 6px; font-size: 20px; }
    .meta { color: #475569; font-size: 12px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
    th { background: #eff6ff; color: #0b3c7a; }
  </style>
</head>
<body>
  <h1>CKPCET Examination Results Summary (Internal Report)</h1>
  <div class="meta">Generated on ${escapeHtml(new Date().toLocaleString("en-IN"))} | Records: ${escapeHtml(filteredResults.length)} | Avg CPI: ${escapeHtml(summary.avgCpi ?? "—")}</div>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Student Name</th>
        <th>Department</th>
        <th>Semester</th>
        <th>Credits</th>
        <th>SPI</th>
        <th>CPI</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${filteredResults
        .map(
          (r) => `
      <tr>
        <td>${escapeHtml(r.enrollment)}</td>
        <td>${escapeHtml(r.name)}</td>
        <td>${escapeHtml(r.department)}</td>
        <td>Sem ${escapeHtml(r.semester)}</td>
        <td>${escapeHtml(`${r.earnedCredits || 0} / ${r.totalCredits || 0}`)}</td>
        <td>${escapeHtml(Number(r.spi).toFixed(2))}</td>
        <td>${escapeHtml(Number(r.cpi).toFixed(2))}</td>
        <td>${escapeHtml(r.status)}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>
</body>
</html>`;
    downloadBlob(
      `CKPCET_Results_Report_${new Date().toISOString().slice(0, 10)}.html`,
      htmlContent
    );
  };

  const badgeClass = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "distinction") return "ares-badge--distinction";
    if (s === "first class" || s === "pass") return "ares-badge--pass";
    if (s === "atkt") return "ares-badge--atkt";
    if (s === "cancelled") return "ares-badge--cancelled";
    return "ares-badge--pending";
  };

  return (
    <div className="ares-page">
      <div className="ares-header">
        <div>
          <p className="ares-kicker">EXAMINATION &amp; EVALUATION</p>
          <h1>Examination &amp; GTU Results</h1>
          <p className="ares-subtitle">
            SPI, CPI, and result status are computed strictly from subject marks &amp; course credits with audit logging
          </p>
        </div>
        <div className="ares-header-actions">
          <button
            type="button"
            className="ares-btn ares-btn--outline"
            onClick={() => setShowAuditLog((v) => !v)}
          >
            <History size={16} />
            <span>{showAuditLog ? "Hide Audit Log" : `Audit Log (${auditLogs.length})`}</span>
          </button>
          <button
            type="button"
            className="ares-btn ares-btn--outline"
            onClick={handleDownloadReport}
            disabled={loading || filteredResults.length === 0}
          >
            <Download size={16} />
            <span>Download Report</span>
          </button>
          <button
            type="button"
            className="ares-btn ares-btn--primary"
            onClick={openPublishModal}
            disabled={studentOptions.length === 0}
          >
            <Plus size={16} />
            <span>Publish / Evaluate Marks</span>
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`ares-banner ares-banner--${statusBanner.type || "success"}`}>
          {statusBanner.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="ares-banner-close"
            aria-label="Close message"
            onClick={() => setStatusBanner({ type: "", text: "" })}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="ares-stats-grid">
        <div className="ares-stat-card">
          <span className="ares-stat-label">Declared Results</span>
          <strong className="ares-stat-value">{summary.totalDeclared}</strong>
          <span className="ares-stat-sub">{summary.activeDeclared} active · {summary.cancelledCount} cancelled</span>
        </div>
        <div className="ares-stat-card">
          <span className="ares-stat-label">Pass Percentage</span>
          <strong className="ares-stat-value ares-stat-value--green">
            {summary.passPct !== null ? `${summary.passPct}%` : "No data"}
          </strong>
          <span className="ares-stat-sub">{summary.atktCount} ATKT records</span>
        </div>
        <div className="ares-stat-card">
          <span className="ares-stat-label">Average CPI</span>
          <strong className="ares-stat-value">
            {summary.avgCpi !== null ? summary.avgCpi : "No data"}
          </strong>
          <span className="ares-stat-sub">Across active marksheets</span>
        </div>
        <div className="ares-stat-card">
          <span className="ares-stat-label">Distinction Holders</span>
          <strong className="ares-stat-value ares-stat-value--blue">{summary.distinctionCount}</strong>
          <span className="ares-stat-sub">CPI ≥ 8.50 without backlog</span>
        </div>
      </div>

      {showAuditLog && (
        <div className="ares-audit-card">
          <div className="ares-audit-header">
            <h3>Examination Audit Trail (Who Changed What &amp; When)</h3>
            <button type="button" className="ares-close-btn" onClick={() => setShowAuditLog(false)}>
              <X size={16} />
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <p className="ares-audit-empty">No administrative result changes logged yet.</p>
          ) : (
            <div className="ares-audit-list">
              {auditLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="ares-audit-item">
                  <div className="ares-audit-meta">
                    <span className="ares-audit-action">{log.action}</span>
                    <strong>{log.changedByName} ({log.changedById})</strong>
                    <span>{formatTimestamp(log.createdAt)}</span>
                  </div>
                  <p>{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="ares-toolbar">
        <div className="ares-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search by student name or enrollment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="ares-filters">
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Status</option>
            <option value="Distinction">Distinction</option>
            <option value="First Class">First Class</option>
            <option value="Pass">Pass</option>
            <option value="ATKT">ATKT</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="ares-state">
          <div className="ares-spinner" />
          <p>Loading examination results...</p>
        </div>
      ) : error ? (
        <div className="ares-state ares-state--error">
          <AlertCircle size={32} />
          <h2>Could not load exam results</h2>
          <p>{error}</p>
          <button type="button" className="ares-btn ares-btn--primary" onClick={fetchResults}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="ares-state">
          <Award size={34} className="ares-muted-icon" />
          <h2>No declared results found</h2>
          <p>Evaluate subject marks for an enrolled student to compute their SPI &amp; CPI.</p>
        </div>
      ) : (
        <div className="ares-table-card">
          <div className="ares-table-wrap">
            <table className="ares-table">
              <thead>
                <tr>
                  <th>Student &amp; Enrollment</th>
                  <th>Department</th>
                  <th>Semester / Session</th>
                  <th>Credits Earned</th>
                  <th>SPI</th>
                  <th>CPI</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((r) => (
                  <tr key={`${r.enrollment}-${r.semester}`} className={r.status === "Cancelled" ? "ares-row--cancelled" : ""}>
                    <td>
                      <div className="ares-student-name">{r.name}</div>
                      <div className="ares-student-enr">{r.enrollment}</div>
                    </td>
                    <td>{r.department}</td>
                    <td>
                      <div>Sem {r.semester}</div>
                      <div className="ares-sub-note">{r.examSession || "Summer 2026"}</div>
                    </td>
                    <td>{r.earnedCredits} / {r.totalCredits}</td>
                    <td><strong className="ares-spi">{Number(r.spi).toFixed(2)}</strong></td>
                    <td><strong className="ares-cpi">{Number(r.cpi).toFixed(2)}</strong></td>
                    <td>
                      <span className={`ares-badge ${badgeClass(r.status)}`}>{r.status}</span>
                      {r.reason && (
                        <div className="ares-reason-note" title={r.reason}>{r.reason}</div>
                      )}
                    </td>
                    <td>
                      <div className="ares-actions">
                        <button
                          type="button"
                          className="ares-icon-btn ares-icon-btn--edit"
                          title="Correct Subject Marks"
                          onClick={() => openCorrectModal(r)}
                        >
                          <Pencil size={15} />
                        </button>
                        {r.status !== "Cancelled" && (
                          <button
                            type="button"
                            className="ares-icon-btn ares-icon-btn--cancel"
                            title="Cancel Result Record"
                            onClick={() => {
                              setCancelTarget(r);
                              setCancelReason("");
                              setCancelError("");
                            }}
                          >
                            <Ban size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EVALUATE / CORRECT SUBJECT MARKS MODAL */}
      {showModal && (
        <div
          className="ares-modal-overlay"
          onClick={() => {
            if (!saving) setShowModal(false);
          }}
        >
          <div className="ares-modal ares-modal--lg" onClick={(e) => e.stopPropagation()}>
            <div className="ares-modal-header">
              <div>
                <h2>
                  {editingResult ? "Correct Subject Marks & Recompute Result" : "Evaluate Subject Marks"}
                </h2>
                <p>
                  Enter subject marks below. SPI, CPI, and pass/ATKT status are derived on the server.
                </p>
              </div>
              <button
                type="button"
                className="ares-close-btn"
                aria-label="Close modal"
                onClick={() => {
                  if (!saving) setShowModal(false);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form className="ares-modal-body" onSubmit={handleSaveMarks}>
              {modalError && (
                <div className="ares-banner ares-banner--error">
                  <AlertCircle size={17} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="ares-field-row">
                <div className="ares-field">
                  <label htmlFor="ares-student-select">Student Record *</label>
                  {editingResult ? (
                    <input
                      id="ares-student-select"
                      type="text"
                      value={`${editingResult.name} (${editingResult.enrollment})`}
                      disabled
                    />
                  ) : (
                    <select
                      id="ares-student-select"
                      value={formData.enrollment}
                      onChange={(e) => handleStudentChange(e.target.value)}
                      required
                    >
                      {studentOptions.map((s) => (
                        <option key={s.enrollment} value={s.enrollment}>
                          {s.name} ({s.enrollment}) — Sem {s.semester}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="ares-field">
                  <label htmlFor="ares-session-input">Exam Session</label>
                  <input
                    id="ares-session-input"
                    type="text"
                    value={formData.examSession}
                    onChange={(e) => setFormData({ ...formData, examSession: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="ares-subjects-box">
                <div className="ares-subjects-head">
                  <strong>Subject Marks &amp; Credit Evaluation</strong>
                  <span>Credits come strictly from the course catalog</span>
                </div>
                <div className="ares-subjects-list">
                  {formData.subjects.map((sub, idx) => {
                    const g = computePreviewGradePoint(sub.marks, sub.maxMarks);
                    return (
                      <div key={sub.courseCode} className="ares-subject-row">
                        <div className="ares-subject-info">
                          <strong>{sub.courseName}</strong>
                          <span>{sub.courseCode} · {sub.credits} Credits</span>
                        </div>
                        <div className="ares-subject-inputs">
                          <label className="ares-sr-only" htmlFor={`marks-${idx}`}>
                            Marks for {sub.courseCode}
                          </label>
                          <input
                            id={`marks-${idx}`}
                            type="number"
                            min="0"
                            step="0.5"
                            placeholder="Marks"
                            value={sub.marks}
                            onChange={(e) => handleSubjectMarkChange(idx, "marks", e.target.value)}
                          />
                          <span>/</span>
                          <label className="ares-sr-only" htmlFor={`max-${idx}`}>
                            Max marks for {sub.courseCode}
                          </label>
                          <input
                            id={`max-${idx}`}
                            type="number"
                            min="1"
                            step="1"
                            placeholder="Max"
                            value={sub.maxMarks}
                            onChange={(e) => handleSubjectMarkChange(idx, "maxMarks", e.target.value)}
                          />
                          <span className="ares-grade-pill">
                            {g.valid ? `${g.grade} (${g.gp})` : "—"}
                          </span>
                          {formData.subjects.length > 1 && (
                            <button
                              type="button"
                              className="ares-remove-sub-btn"
                              title="Remove subject from list"
                              onClick={() => handleRemoveSubjectRow(idx)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {coursesCatalog.length > 0 && (
                  <div className="ares-add-subject-row">
                    <select
                      value={extraCourseCode}
                      onChange={(e) => setExtraCourseCode(e.target.value)}
                      aria-label="Add course to evaluation"
                    >
                      <option value="">Add course from catalog...</option>
                      {coursesCatalog
                        .filter((c) => !formData.subjects.some((s) => s.courseCode === c.code))
                        .map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} — {c.name} ({c.credits} cr, Sem {c.semester})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="ares-btn ares-btn--outline"
                      onClick={handleAddSubjectRow}
                      disabled={!extraCourseCode}
                    >
                      Add Course
                    </button>
                  </div>
                )}
              </div>

              <div className="ares-field">
                <label htmlFor="ares-reason-input">Evaluation / Correction Note (Audit Log)</label>
                <input
                  id="ares-reason-input"
                  type="text"
                  placeholder="e.g., Rechecking marks verified or internal theory score published"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>

              <div className="ares-readonly-box">
                <div>
                  <span>Computed Semester SPI:</span>
                  <strong>{previewMetrics.spi}</strong>
                </div>
                <div>
                  <span>Credits Earned / Total:</span>
                  <strong>{previewMetrics.credits}</strong>
                </div>
                <div>
                  <span>Derived Status:</span>
                  <strong>{previewMetrics.status}</strong>
                </div>
              </div>

              <div className="ares-modal-footer">
                <button
                  type="button"
                  className="ares-btn ares-btn--outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Close
                </button>
                <button type="submit" className="ares-btn ares-btn--primary" disabled={saving}>
                  {saving ? "Computing & Saving..." : "Save Subject Marks"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL RESULT CONFIRMATION MODAL */}
      {cancelTarget && (
        <div
          className="ares-modal-overlay"
          onClick={() => {
            if (!cancelling) setCancelTarget(null);
          }}
        >
          <div className="ares-modal ares-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="ares-modal-header">
              <div>
                <h2>Cancel Exam Result</h2>
                <p>
                  {cancelTarget.name} ({cancelTarget.enrollment}) · Sem {cancelTarget.semester}
                </p>
              </div>
              <button
                type="button"
                className="ares-close-btn"
                onClick={() => {
                  if (!cancelling) setCancelTarget(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <form className="ares-modal-body" onSubmit={handleConfirmCancelResult}>
              {cancelError && (
                <div className="ares-banner ares-banner--error">
                  <AlertCircle size={17} />
                  <span>{cancelError}</span>
                </div>
              )}
              <p className="ares-confirm-copy">
                Exam results are never permanently deleted. Cancelling marks this semester result as{" "}
                <strong>Cancelled</strong> while retaining the original numbers and logging who
                cancelled it in the audit trail.
              </p>
              <div className="ares-field">
                <label htmlFor="ares-cancel-reason">Cancellation Reason *</label>
                <input
                  id="ares-cancel-reason"
                  type="text"
                  placeholder="Enter reason for cancelling this result..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                />
              </div>
              <div className="ares-modal-footer">
                <button
                  type="button"
                  className="ares-btn ares-btn--outline"
                  onClick={() => setCancelTarget(null)}
                  disabled={cancelling}
                >
                  Back
                </button>
                <button type="submit" className="ares-btn ares-btn--danger" disabled={cancelling}>
                  {cancelling ? "Cancelling..." : "Confirm Cancel Result"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminResults;
