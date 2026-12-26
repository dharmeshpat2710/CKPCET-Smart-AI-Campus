import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Save,
  CheckCheck,
  Users,
  CheckCircle2,
  Download,
  Search,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./FacultyAttendance.css";

function getLocalIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function FacultyAttendance() {
  const navigate = useNavigate();
  const todayLocal = getLocalIsoDate();

  const [facultyInfo, setFacultyInfo] = useState({ name: "", department: "" });
  const [courseOptions, setCourseOptions] = useState([]);
  const [semesterOptions, setSemesterOptions] = useState([]);
  const [departmentOptions, setDepartmentOptions] = useState([]);

  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedSemesterId, setSelectedSemesterId] = useState("All");
  const [selectedCourseCode, setSelectedCourseCode] = useState("");
  const [date, setDate] = useState(todayLocal);
  const [maxDate, setMaxDate] = useState(todayLocal);
  const [searchStudent, setSearchStudent] = useState("");

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [alreadyRecorded, setAlreadyRecorded] = useState(false);

  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rosterError, setRosterError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const rosterRequestRef = useRef(0);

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
        throw new Error(data?.message || "Failed to load faculty course options.");
      }

      const courses = Array.isArray(data.courses) ? data.courses : [];
      setFacultyInfo(data.faculty || { name: "", department: "" });
      setCourseOptions(courses);
      setSemesterOptions(Array.isArray(data.semesters) ? data.semesters : []);
      setDepartmentOptions(Array.isArray(data.departments) ? data.departments : []);

      if (data.todayLocalDate) {
        setMaxDate(data.todayLocalDate);
        setDate((prev) => (prev > data.todayLocalDate ? data.todayLocalDate : prev));
      }

      setSelectedCourseCode((prev) => {
        if (prev && courses.some((c) => c.id === prev)) return prev;
        return courses[0]?.id || "";
      });
    } catch (err) {
      setOptionsError(err.message || "Unable to connect to campus server.");
    } finally {
      setOptionsLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const visibleCourses = courseOptions.filter((c) => {
    const deptOk =
      selectedDepartment === "All" || c.department === selectedDepartment;
    const semOk =
      selectedSemesterId === "All" || String(c.semesterNumber) === String(selectedSemesterId);
    return deptOk && semOk;
  });

  useEffect(() => {
    if (visibleCourses.length === 0) {
      setSelectedCourseCode("");
      return;
    }
    if (!visibleCourses.some((c) => c.id === selectedCourseCode)) {
      setSelectedCourseCode(visibleCourses[0].id);
    }
  }, [selectedDepartment, selectedSemesterId, courseOptions]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchRoster = useCallback(async () => {
    if (!selectedCourseCode) {
      setStudents([]);
      setAttendance({});
      setAlreadyRecorded(false);
      setRosterError("");
      setLoading(false);
      return;
    }

    if (date > maxDate) {
      setStudents([]);
      setAttendance({});
      setRosterError("Attendance cannot be viewed or marked for future dates.");
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const reqId = rosterRequestRef.current + 1;
    rosterRequestRef.current = reqId;

    setLoading(true);
    setRosterError("");
    setActionError("");
    setSaveMessage("");
    setStudents([]);
    setAttendance({});
    setHasUnsavedChanges(false);

    try {
      const params = new URLSearchParams({
        courseCode: selectedCourseCode,
        date,
      });

      const res = await fetch(`${API_BASE_URL}/faculty/attendance?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (reqId !== rosterRequestRef.current) return;

      if (res.status === 401 || res.status === 403) {
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Access denied for this course.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !Array.isArray(data.roster)) {
        throw new Error(data?.message || "Failed to load student roster.");
      }

      setStudents(data.roster);
      setAlreadyRecorded(Boolean(data.alreadyRecorded));
      const attMap = {};
      data.roster.forEach((st) => {
        attMap[st.roll] = st.status || "Present";
      });
      setAttendance(attMap);
      setHasUnsavedChanges(false);
    } catch (err) {
      if (reqId !== rosterRequestRef.current) return;
      setStudents([]);
      setAttendance({});
      setRosterError(err.message || "Could not load attendance roster.");
    } finally {
      if (reqId === rosterRequestRef.current) {
        setLoading(false);
      }
    }
  }, [selectedCourseCode, date, maxDate, handleUnauthorized]);

  useEffect(() => {
    if (!optionsLoading && !optionsError) {
      fetchRoster();
    }
  }, [fetchRoster, optionsLoading, optionsError]);

  const confirmFilterChange = (applyChange) => {
    if (
      hasUnsavedChanges &&
      !window.confirm("You have unsaved attendance changes. Discard changes and switch filter?")
    ) {
      return;
    }
    applyChange();
  };

  const handleAttendanceToggle = (roll, status) => {
    setAttendance((prev) => ({
      ...prev,
      [roll]: status,
    }));
    setHasUnsavedChanges(true);
    setSaveMessage("");
    setActionError("");
  };

  const markAllPresent = () => {
    const updated = {};
    students.forEach((s) => {
      updated[s.roll] = "Present";
    });
    setAttendance(updated);
    setHasUnsavedChanges(true);
    setSaveMessage("");
    setActionError("");
  };

  const markAllAbsent = () => {
    if (
      !window.confirm(
        `Are you sure you want to mark all ${students.length} students Absent for ${date}?`
      )
    ) {
      return;
    }
    const updated = {};
    students.forEach((s) => {
      updated[s.roll] = "Absent";
    });
    setAttendance(updated);
    setHasUnsavedChanges(true);
    setSaveMessage("");
    setActionError("");
  };

  const handleSave = async () => {
    if (loading || rosterError || saving || students.length === 0) return;

    if (date > maxDate) {
      setActionError("Attendance cannot be saved for future dates.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setSaving(true);
    setActionError("");
    setSaveMessage("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/attendance`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courseCode: selectedCourseCode,
          date,
          attendance,
        }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save attendance.");
      }

      setHasUnsavedChanges(false);
      setAlreadyRecorded(true);
      setSaveMessage(data.message || "Attendance saved successfully.");
      setTimeout(() => setSaveMessage(""), 5000);
    } catch (err) {
      setActionError(err.message || "Error saving attendance.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetSession = async () => {
    if (!selectedCourseCode || loading || saving) return;
    if (
      !window.confirm(
        `Are you sure you want to reset recorded attendance for ${selectedCourseCode} on ${date}?`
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
      const params = new URLSearchParams({ courseCode: selectedCourseCode, date });
      const res = await fetch(`${API_BASE_URL}/faculty/attendance?${params.toString()}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to clear session.");
      }

      setHasUnsavedChanges(false);
      await fetchRoster();
      setSaveMessage(data.message || "Session attendance cleared.");
    } catch (err) {
      setActionError(err.message || "Error resetting attendance session.");
    }
  };

  const selectedCourseObj = courseOptions.find((c) => c.id === selectedCourseCode);

  const handleDownloadReport = () => {
    if (!selectedCourseObj) return;
    const courseLabel = `${selectedCourseObj.name} (${selectedCourseObj.code})`;
    const deptLabel = selectedCourseObj.department || facultyInfo.department || "Department";
    const semLabel = selectedCourseObj.semesterLabel || "";
    const facLabel = facultyInfo.name || "Faculty";

    const rowsHtml = students
      .map((s) => {
        const status = attendance[s.roll] === "Absent" ? "Absent" : "Present";
        const effectiveHeld = (Number(s.priorHeld) || 0) + 1;
        const effectiveAttended =
          (Number(s.priorAttended) || 0) + (status === "Present" ? 1 : 0);
        const pct = Math.round((effectiveAttended / effectiveHeld) * 100);
        const standing = pct >= 75 ? "Good Standing" : "Below 75%";

        return `<tr>
          <td>${escapeHtml(s.roll)}</td>
          <td>${escapeHtml(s.name)}</td>
          <td><strong>${escapeHtml(status)}</strong></td>
          <td>${pct}% (${effectiveAttended}/${effectiveHeld})</td>
          <td>${escapeHtml(standing)}</td>
        </tr>`;
      })
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Attendance Report - ${escapeHtml(selectedCourseObj.code)}</title>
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
  <h3>Classroom Attendance Report — ${escapeHtml(deptLabel)}</h3>
  <p><strong>Course:</strong> ${escapeHtml(courseLabel)} | <strong>${escapeHtml(semLabel)}</strong> | <strong>Date:</strong> ${escapeHtml(date)}</p>
  <p><strong>Faculty:</strong> ${escapeHtml(facLabel)}</p>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Student Name</th>
        <th>Session Status</th>
        <th>Course Attendance</th>
        <th>75% Standing</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

    const safeCode = String(selectedCourseObj.code || "course").replace(/[^a-zA-Z0-9_-]/g, "_");
    downloadBlob(`Attendance_Report_${safeCode}_${date}.html`, html);
  };

  const filteredStudents = students.filter(
    (s) =>
      String(s.name || "").toLowerCase().includes(searchStudent.toLowerCase()) ||
      String(s.roll || "").includes(searchStudent)
  );

  const presentCount = Object.values(attendance).filter((s) => s === "Present").length;
  const absentCount = students.length - presentCount;
  const isSaveDisabled = loading || Boolean(rosterError) || saving || students.length === 0;

  if (optionsLoading) {
    return (
      <div className="fatt-page">
        <div className="fatt-state" role="status" aria-live="polite">
          <div className="fatt-spinner" aria-hidden="true" />
          <h2>Loading Attendance Register</h2>
          <p>Retrieving your assigned courses and semesters...</p>
        </div>
      </div>
    );
  }

  if (optionsError) {
    return (
      <div className="fatt-page">
        <div className="fatt-state fatt-state--error" role="alert">
          <AlertCircle size={32} className="fatt-state-icon--error" />
          <h2>Could not load attendance options</h2>
          <p>{optionsError}</p>
          <button type="button" className="fatt-btn fatt-btn--primary" onClick={loadOptions}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fatt-page">
      <header className="fatt-header">
        <div>
          <p className="fatt-kicker">FACULTY PORTAL</p>
          <h1>Classroom Attendance Register</h1>
          <p className="fatt-subtitle">
            Mark and update lecture attendance for your assigned courses.
          </p>
        </div>

        <div className="fatt-header-actions">
          <button
            type="button"
            className="fatt-btn fatt-btn--secondary"
            onClick={handleDownloadReport}
            disabled={students.length === 0 || loading}
          >
            <Download size={16} aria-hidden="true" />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            className="fatt-btn fatt-btn--secondary"
            onClick={markAllPresent}
            disabled={students.length === 0 || loading}
          >
            <CheckCheck size={16} aria-hidden="true" />
            <span>Mark All Present</span>
          </button>

          <button
            type="button"
            className="fatt-btn fatt-btn--secondary"
            onClick={markAllAbsent}
            disabled={students.length === 0 || loading}
          >
            <XCircle size={16} aria-hidden="true" />
            <span>Mark All Absent</span>
          </button>

          <button
            type="button"
            className="fatt-btn fatt-btn--danger"
            onClick={handleResetSession}
            disabled={!selectedCourseCode || loading || saving}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Reset Session</span>
          </button>
        </div>
      </header>

      {saveMessage && (
        <div className="fatt-banner fatt-banner--success" role="status">
          <CheckCircle2 size={18} />
          <span>{saveMessage}</span>
        </div>
      )}

      {actionError && (
        <div className="fatt-banner fatt-banner--error" role="alert">
          <AlertCircle size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="fatt-banner fatt-banner--warn" role="status">
          <AlertTriangle size={18} />
          <span>You have unsaved attendance changes for {date}. Click Save Attendance to persist them.</span>
        </div>
      )}

      <div className="fatt-card">
        {/* FILTERS */}
        <div className="fatt-filters">
          <div className="fatt-field">
            <label htmlFor="fatt-dept">Department</label>
            <select
              id="fatt-dept"
              value={selectedDepartment}
              onChange={(e) => {
                const val = e.target.value;
                confirmFilterChange(() => setSelectedDepartment(val));
              }}
            >
              <option value="All">All Departments</option>
              {departmentOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="fatt-field">
            <label htmlFor="fatt-sem">Semester</label>
            <select
              id="fatt-sem"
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

          <div className="fatt-field fatt-field--wide">
            <label htmlFor="fatt-course">Assigned Course</label>
            <select
              id="fatt-course"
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

          <div className="fatt-field">
            <label htmlFor="fatt-date">Lecture Date</label>
            <input
              id="fatt-date"
              type="date"
              max={maxDate}
              value={date}
              onChange={(e) => {
                const val = e.target.value;
                if (val && val > maxDate) {
                  setActionError("Future dates cannot be selected for attendance.");
                  return;
                }
                confirmFilterChange(() => setDate(val));
              }}
            />
          </div>
        </div>

        {/* STATS BAR */}
        <div className="fatt-toolbar">
          <div className="fatt-pills">
            <span className="fatt-pill fatt-pill--blue">
              <Users size={14} aria-hidden="true" /> Total: {students.length}
            </span>
            <span className="fatt-pill fatt-pill--green">Present: {presentCount}</span>
            <span className="fatt-pill fatt-pill--red">Absent: {absentCount}</span>
            <span className="fatt-pill fatt-pill--neutral">
              Session Rate:{" "}
              <strong>
                {students.length > 0
                  ? Math.round((presentCount / students.length) * 100)
                  : 0}
                %
              </strong>
            </span>
            {alreadyRecorded && (
              <span className="fatt-pill fatt-pill--saved">Saved for {date}</span>
            )}
          </div>

          <div className="fatt-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search student or enrollment..."
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              aria-label="Search student roster"
            />
          </div>
        </div>

        {/* TABLE / STATES */}
        {loading ? (
          <div className="fatt-state fatt-state--compact" role="status">
            <div className="fatt-spinner" aria-hidden="true" />
            <p>Loading student roster...</p>
          </div>
        ) : rosterError ? (
          <div className="fatt-state fatt-state--compact fatt-state--error" role="alert">
            <AlertCircle size={26} className="fatt-state-icon--error" />
            <p>{rosterError}</p>
            <button type="button" className="fatt-btn fatt-btn--secondary" onClick={fetchRoster}>
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="fatt-state fatt-state--compact">
            <Users size={30} className="fatt-state-icon--muted" />
            <p>
              {courseOptions.length === 0
                ? "No courses are assigned to your account."
                : "No students found for this course."}
            </p>
          </div>
        ) : (
          <div className="fatt-table-wrap">
            <table className="fatt-table">
              <thead>
                <tr>
                  <th>Enrollment</th>
                  <th>Student Name</th>
                  <th>Course Attendance</th>
                  <th>75% Standing</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => {
                  const isPres = attendance[student.roll] !== "Absent";
                  const effectiveHeld = (Number(student.priorHeld) || 0) + 1;
                  const effectiveAttended =
                    (Number(student.priorAttended) || 0) + (isPres ? 1 : 0);
                  const cumPct = Math.round((effectiveAttended / effectiveHeld) * 100);
                  const isWarning = cumPct < 75;

                  return (
                    <tr key={student.roll}>
                      <td>
                        <code>{student.roll}</code>
                      </td>
                      <td>
                        <strong>{student.name}</strong>
                      </td>
                      <td>
                        <div className="fatt-pct-cell">
                          <strong>{cumPct}%</strong>
                          <span>
                            ({effectiveAttended}/{effectiveHeld})
                          </span>
                        </div>
                      </td>
                      <td>
                        {isWarning ? (
                          <span className="fatt-badge fatt-badge--warn">
                            <AlertTriangle size={12} aria-hidden="true" /> Below 75%
                          </span>
                        ) : (
                          <span className="fatt-badge fatt-badge--ok">Good Standing</span>
                        )}
                      </td>
                      <td>
                        <div className="fatt-status-btns">
                          <button
                            type="button"
                            className={`fatt-toggle fatt-toggle--present ${
                              isPres ? "fatt-toggle--active" : ""
                            }`}
                            onClick={() => handleAttendanceToggle(student.roll, "Present")}
                          >
                            Present
                          </button>

                          <button
                            type="button"
                            className={`fatt-toggle fatt-toggle--absent ${
                              !isPres ? "fatt-toggle--active" : ""
                            }`}
                            onClick={() => handleAttendanceToggle(student.roll, "Absent")}
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="fatt-footer">
          <button
            type="button"
            className="fatt-btn fatt-btn--secondary"
            onClick={handleDownloadReport}
            disabled={students.length === 0 || loading}
          >
            <Download size={16} aria-hidden="true" />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            className="fatt-btn fatt-btn--primary"
            onClick={handleSave}
            disabled={isSaveDisabled}
          >
            <Save size={16} aria-hidden="true" />
            <span>{saving ? "Saving..." : "Save Attendance"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default FacultyAttendance;
