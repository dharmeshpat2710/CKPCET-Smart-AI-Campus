import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Save,
  Download,
  Award,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Users,
  RotateCcw,
  Search,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./FacultyMarks.css";

function computeInternalGradeClient(score, maxMarks) {
  if (score === "" || score === null || score === undefined) {
    return { grade: "", gp: null, remarks: "" };
  }
  const m = Number(score);
  if (!Number.isFinite(m)) return { grade: "", gp: null, remarks: "" };
  const pct = maxMarks > 0 ? (m / maxMarks) * 100 : 0;
  if (pct >= 85) return { grade: "AA", gp: 10, remarks: "Outstanding" };
  if (pct >= 75) return { grade: "AB", gp: 9, remarks: "Excellent" };
  if (pct >= 65) return { grade: "BB", gp: 8, remarks: "Good" };
  if (pct >= 55) return { grade: "BC", gp: 7, remarks: "Above Average" };
  if (pct >= 45) return { grade: "CC", gp: 6, remarks: "Average" };
  if (pct >= 40) return { grade: "CD", gp: 5, remarks: "Pass" };
  return { grade: "FF", gp: 0, remarks: "Needs Improvement" };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function FacultyMarks() {
  const navigate = useNavigate();

  const [facultyInfo, setFacultyInfo] = useState({ name: "", department: "" });
  const [courseOptions, setCourseOptions] = useState([]);
  const [semesterOptions, setSemesterOptions] = useState([]);
  const [examOptions, setExamOptions] = useState([]);

  const [selectedSemesterId, setSelectedSemesterId] = useState("All");
  const [selectedCourseCode, setSelectedCourseCode] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");
  const [maxMarks, setMaxMarks] = useState(30);

  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rosterError, setRosterError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const marksRequestRef = useRef(0);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("faculty_profile");
    navigate("/login", { replace: true });
  }, [navigate]);

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  const loadOptions = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "faculty") {
      handleUnauthorized();
      return;
    }

    setOptionsLoading(true);
    setOptionsError("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/options`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load evaluation options.");
      }

      const courses = Array.isArray(data.courses) ? data.courses : [];
      const exams = Array.isArray(data.exams) ? data.exams : [];
      setFacultyInfo(data.faculty || { name: "", department: "" });
      setCourseOptions(courses);
      setSemesterOptions(Array.isArray(data.semesters) ? data.semesters : []);
      setExamOptions(exams);

      setSelectedCourseCode((prev) => {
        if (prev && courses.some((c) => c.id === prev)) return prev;
        return courses[0]?.id || "";
      });
      setSelectedExamId((prev) => {
        if (prev && exams.some((ex) => ex.id === prev)) return prev;
        return exams[0]?.id || "";
      });
      if (exams[0]?.maxMarks) {
        setMaxMarks(Number(exams[0].maxMarks));
      }
    } catch (err) {
      setOptionsError(err.message || "Unable to connect to campus server.");
    } finally {
      setOptionsLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const visibleCourses = courseOptions.filter(
    (c) =>
      selectedSemesterId === "All" ||
      String(c.semesterNumber) === String(selectedSemesterId)
  );

  useEffect(() => {
    if (visibleCourses.length === 0) {
      setSelectedCourseCode("");
      return;
    }
    if (!visibleCourses.some((c) => c.id === selectedCourseCode)) {
      setSelectedCourseCode(visibleCourses[0].id);
    }
  }, [selectedSemesterId, courseOptions]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMarks = useCallback(async () => {
    if (!selectedCourseCode || !selectedExamId) {
      setStudents([]);
      setRosterError("");
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const reqId = marksRequestRef.current + 1;
    marksRequestRef.current = reqId;

    setLoading(true);
    setRosterError("");
    setActionError("");
    setSaveMessage("");
    setStudents([]);
    setHasUnsavedChanges(false);

    try {
      const params = new URLSearchParams({
        courseCode: selectedCourseCode,
        examId: selectedExamId,
      });

      const res = await fetch(`${API_BASE_URL}/faculty/marks?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (reqId !== marksRequestRef.current) return;

      if (res.status === 401 || res.status === 403) {
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Access denied for this course.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !Array.isArray(data.marks)) {
        throw new Error(data?.message || "Failed to load marks roster.");
      }

      setMaxMarks(Number(data.maxMarks) || 30);
      setStudents(data.marks);
      setHasUnsavedChanges(false);
    } catch (err) {
      if (reqId !== marksRequestRef.current) return;
      setStudents([]);
      setRosterError(err.message || "Could not load student marks.");
    } finally {
      if (reqId === marksRequestRef.current) {
        setLoading(false);
      }
    }
  }, [selectedCourseCode, selectedExamId, handleUnauthorized]);

  useEffect(() => {
    if (!optionsLoading && !optionsError) {
      fetchMarks();
    }
  }, [fetchMarks, optionsLoading, optionsError]);

  const confirmFilterChange = (applyChange) => {
    if (
      hasUnsavedChanges &&
      !window.confirm("You have unsaved marks changes. Discard changes and switch filter?")
    ) {
      return;
    }
    applyChange();
  };

  const handleMarksChange = (roll, rawValue) => {
    setSaveMessage("");
    setActionError("");

    const trimmed = String(rawValue);
    if (trimmed === "") {
      setStudents((prev) =>
        prev.map((s) =>
          s.roll === roll
            ? { ...s, marks: "", grade: "", gp: null, remarks: "" }
            : s
        )
      );
      setHasUnsavedChanges(true);
      return;
    }

    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0 || num > maxMarks) {
      setActionError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }

    const info = computeInternalGradeClient(num, maxMarks);
    setStudents((prev) =>
      prev.map((s) =>
        s.roll === roll
          ? {
              ...s,
              marks: num,
              grade: info.grade,
              gp: info.gp,
              remarks: info.remarks,
            }
          : s
      )
    );
    setHasUnsavedChanges(true);
  };

  const handleSaveMarks = async () => {
    if (loading || rosterError || saving || students.length === 0) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setSaving(true);
    setActionError("");
    setSaveMessage("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/marks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courseCode: selectedCourseCode,
          examId: selectedExamId,
          marksList: students,
        }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save marks.");
      }

      setHasUnsavedChanges(false);
      setSaveMessage(data.message || "Internal marks saved successfully.");
      setTimeout(() => setSaveMessage(""), 5000);
    } catch (err) {
      setActionError(err.message || "Error saving marks.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetMarks = async () => {
    if (!selectedCourseCode || !selectedExamId || loading || saving) return;
    if (
      !window.confirm(
        `Are you sure you want to clear all saved marks for ${selectedCourseCode}?`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setActionError("");
    setSaveMessage("");

    try {
      const params = new URLSearchParams({
        courseCode: selectedCourseCode,
        examId: selectedExamId,
      });
      const res = await fetch(`${API_BASE_URL}/faculty/marks?${params.toString()}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to clear marks.");
      }

      setHasUnsavedChanges(false);
      await fetchMarks();
      setSaveMessage(data.message || "Marks cleared successfully.");
    } catch (err) {
      setActionError(err.message || "Error resetting marks.");
    }
  };

  const selectedCourseObj = courseOptions.find((c) => c.id === selectedCourseCode);
  const selectedExamObj = examOptions.find((e) => e.id === selectedExamId);

  const handleDownloadReport = () => {
    if (!selectedCourseObj) return;
    const courseLabel = `${selectedCourseObj.name} (${selectedCourseObj.code})`;
    const semLabel = selectedCourseObj.semesterLabel || "";
    const examLabel = selectedExamObj?.label || "";
    const facLabel = facultyInfo.name || "Faculty";

    const rowsHtml = students
      .map((s) => {
        const displayScore =
          s.marks === "" || s.marks === null || s.marks === undefined ? "-" : s.marks;
        const displayGrade = s.grade || "-";
        const displayGp =
          s.gp === null || s.gp === undefined ? "-" : `${s.gp} / 10`;
        const displayRemarks = s.remarks || "-";

        return `<tr>
          <td>${escapeHtml(s.roll)}</td>
          <td>${escapeHtml(s.name)}</td>
          <td><strong>${escapeHtml(displayScore)}</strong> / ${escapeHtml(maxMarks)}</td>
          <td>${escapeHtml(displayGrade)}</td>
          <td>${escapeHtml(displayGp)}</td>
          <td>${escapeHtml(displayRemarks)}</td>
        </tr>`;
      })
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Internal Marks Report - ${escapeHtml(selectedCourseObj.code)}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 30px; line-height: 1.6; color: #0f172a; }
    h2, h3 { color: #0b3c7a; margin: 4px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #0b3c7a; color: #ffffff; }
  </style>
</head>
<body>
  <h2>C.K. Pithawala College of Engineering &amp; Technology</h2>
  <h3>Internal Evaluation Marks Report (Unofficial)</h3>
  <p><strong>Course:</strong> ${escapeHtml(courseLabel)} | <strong>${escapeHtml(semLabel)}</strong> | <strong>Component:</strong> ${escapeHtml(examLabel)}</p>
  <p><strong>Faculty:</strong> ${escapeHtml(facLabel)}</p>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Student Name</th>
        <th>Marks</th>
        <th>Internal Grade (Unofficial)</th>
        <th>Internal Points</th>
        <th>Remarks</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

    const safeCode = String(selectedCourseObj.code || "course").replace(/[^a-zA-Z0-9_-]/g, "_");
    downloadBlob(`Internal_Marks_Report_${safeCode}.html`, html);
  };

  const filteredStudents = students.filter(
    (s) =>
      String(s.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(s.roll || "").includes(searchQuery)
  );

  const gradedStudents = students.filter(
    (s) => s.marks !== "" && s.marks !== null && s.marks !== undefined
  );
  const totalScored = gradedStudents.reduce((acc, s) => acc + Number(s.marks), 0);
  const avgMarks =
    gradedStudents.length > 0
      ? (totalScored / gradedStudents.length).toFixed(1)
      : "-";
  const passCount = gradedStudents.filter(
    (s) => Number(s.marks) >= Math.ceil(maxMarks * 0.4)
  ).length;
  const passRate =
    gradedStudents.length > 0
      ? Math.round((passCount / gradedStudents.length) * 100)
      : 0;

  const isSaveDisabled = loading || Boolean(rosterError) || saving || students.length === 0;

  if (optionsLoading) {
    return (
      <div className="fmrk-page">
        <div className="fmrk-state" role="status" aria-live="polite">
          <div className="fmrk-spinner" aria-hidden="true" />
          <h2>Loading Marks Ledger</h2>
          <p>Retrieving your assigned courses and evaluation components...</p>
        </div>
      </div>
    );
  }

  if (optionsError) {
    return (
      <div className="fmrk-page">
        <div className="fmrk-state fmrk-state--error" role="alert">
          <AlertCircle size={32} className="fmrk-state-icon--error" />
          <h2>Could not load marks options</h2>
          <p>{optionsError}</p>
          <button type="button" className="fmrk-btn fmrk-btn--primary" onClick={loadOptions}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fmrk-page">
      <header className="fmrk-header">
        <div>
          <p className="fmrk-kicker">FACULTY PORTAL</p>
          <h1>Internal Evaluation &amp; Marks</h1>
          <p className="fmrk-subtitle">
            Enter and review unofficial internal assessment marks for your assigned courses.
          </p>
        </div>

        <div className="fmrk-header-actions">
          <button
            type="button"
            className="fmrk-btn fmrk-btn--secondary"
            onClick={handleDownloadReport}
            disabled={students.length === 0 || loading}
          >
            <Download size={16} aria-hidden="true" />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            className="fmrk-btn fmrk-btn--danger"
            onClick={handleResetMarks}
            disabled={!selectedCourseCode || loading || saving}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Reset Marks</span>
          </button>
        </div>
      </header>

      {saveMessage && (
        <div className="fmrk-banner fmrk-banner--success" role="status">
          <CheckCircle2 size={18} />
          <span>{saveMessage}</span>
        </div>
      )}

      {actionError && (
        <div className="fmrk-banner fmrk-banner--error" role="alert">
          <AlertCircle size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="fmrk-banner fmrk-banner--warn" role="status">
          <AlertTriangle size={18} />
          <span>You have unsaved marks changes. Click Save Marks Statement to persist them.</span>
        </div>
      )}

      <div className="fmrk-card">
        {/* FILTERS */}
        <div className="fmrk-filters">
          <div className="fmrk-field">
            <label htmlFor="fmrk-sem">Semester</label>
            <select
              id="fmrk-sem"
              value={selectedSemesterId}
              onChange={(e) => {
                const val = e.target.value;
                confirmFilterChange(() => setSelectedSemesterId(val));
              }}
            >
              <option value="All">All Semesters</option>
              {semesterOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="fmrk-field fmrk-field--wide">
            <label htmlFor="fmrk-course">Assigned Course</label>
            <select
              id="fmrk-course"
              value={selectedCourseCode}
              onChange={(e) => {
                const val = e.target.value;
                confirmFilterChange(() => setSelectedCourseCode(val));
              }}
            >
              {visibleCourses.length === 0 ? (
                <option value="">No assigned courses match filter</option>
              ) : (
                visibleCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="fmrk-field">
            <label htmlFor="fmrk-exam">Evaluation Component</label>
            <select
              id="fmrk-exam"
              value={selectedExamId}
              onChange={(e) => {
                const val = e.target.value;
                confirmFilterChange(() => setSelectedExamId(val));
              }}
            >
              {examOptions.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* STATS & SAVE BAR */}
        <div className="fmrk-toolbar">
          <div className="fmrk-pills">
            <span className="fmrk-pill fmrk-pill--blue">
              <Users size={14} aria-hidden="true" /> Enrolled: {students.length}
            </span>
            <span className="fmrk-pill fmrk-pill--neutral">
              Graded: {gradedStudents.length} / {students.length}
            </span>
            <span className="fmrk-pill fmrk-pill--green">
              Average: {avgMarks} / {maxMarks}
            </span>
            <span className="fmrk-pill fmrk-pill--blue">
              Pass Rate: {passRate}%
            </span>
          </div>

          <div className="fmrk-toolbar-right">
            <div className="fmrk-search">
              <Search size={14} aria-hidden="true" />
              <input
                type="text"
                placeholder="Search roll or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search enrolled students"
              />
            </div>

            <button
              type="button"
              className="fmrk-btn fmrk-btn--primary"
              onClick={handleSaveMarks}
              disabled={isSaveDisabled}
            >
              <Save size={16} aria-hidden="true" />
              <span>{saving ? "Saving..." : "Save Marks Statement"}</span>
            </button>
          </div>
        </div>

        {/* MARKS TABLE / STATES */}
        {loading ? (
          <div className="fmrk-state fmrk-state--compact" role="status">
            <div className="fmrk-spinner" aria-hidden="true" />
            <p>Loading course marks roster...</p>
          </div>
        ) : rosterError ? (
          <div className="fmrk-state fmrk-state--compact fmrk-state--error" role="alert">
            <AlertCircle size={26} className="fmrk-state-icon--error" />
            <p>{rosterError}</p>
            <button type="button" className="fmrk-btn fmrk-btn--secondary" onClick={fetchMarks}>
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="fmrk-state fmrk-state--compact">
            <Award size={30} className="fmrk-state-icon--muted" />
            <p>
              {courseOptions.length === 0
                ? "No courses are assigned to your account."
                : "No enrolled student records found for this course."}
            </p>
          </div>
        ) : (
          <div className="fmrk-table-wrap">
            <table className="fmrk-table">
              <thead>
                <tr>
                  <th>Enrollment No</th>
                  <th>Student Name</th>
                  <th>Obtained Marks (Max {maxMarks})</th>
                  <th>Internal Grade (Unofficial)</th>
                  <th>Internal Points</th>
                  <th>Remarks</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.roll}>
                    <td>
                      <code>{student.roll}</code>
                    </td>
                    <td>
                      <strong>{student.name}</strong>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={maxMarks}
                        step="1"
                        placeholder="—"
                        className="fmrk-score-input"
                        value={
                          student.marks === null || student.marks === undefined
                            ? ""
                            : student.marks
                        }
                        onChange={(e) => handleMarksChange(student.roll, e.target.value)}
                        aria-label={`Marks for ${student.name}`}
                      />
                    </td>
                    <td>
                      {student.grade ? (
                        <span className="fmrk-grade-badge">{student.grade}</span>
                      ) : (
                        <span className="fmrk-muted">-</span>
                      )}
                    </td>
                    <td>
                      <strong>
                        {student.gp !== null && student.gp !== undefined
                          ? `${student.gp} / 10`
                          : "-"}
                      </strong>
                    </td>
                    <td>
                      <span className="fmrk-muted">{student.remarks || "-"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default FacultyMarks;
