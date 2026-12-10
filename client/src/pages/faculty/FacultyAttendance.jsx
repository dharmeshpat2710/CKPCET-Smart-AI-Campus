import "./FacultyAttendance.css";
import { useState, useEffect } from "react";
import {
  CalendarCheck,
  Save,
  CheckCheck,
  Users,
  CheckCircle2,
  Download,
  Search,
  Filter,
  AlertTriangle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";

function FacultyAttendance() {
  const [department, setDepartment] = useState("Information Technology");
  const [semester, setSemester] = useState("Semester 5");
  const [subject, setSubject] = useState("Advanced DBMS (3150710)");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [searchStudent, setSearchStudent] = useState("");
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // Fetch student roster & attendance from backend
  const fetchRoster = () => {
    setLoading(true);
    setSaveSuccess(false);
    const params = new URLSearchParams({
      department,
      semester,
      subject,
      date,
    });

    fetch(`http://localhost:5000/api/faculty/attendance?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.roster)) {
          setStudents(data.roster);
          const attMap = {};
          data.roster.forEach((st) => {
            attMap[st.roll] = st.status || "Present";
          });
          setAttendance(attMap);
        }
      })
      .catch((err) => console.warn("Using fallback attendance roster:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRoster();
  }, [department, semester, subject, date]);

  const handleAttendance = (roll, status) => {
    setAttendance((prev) => ({
      ...prev,
      [roll]: status,
    }));
    setSaveSuccess(false);
  };

  const markAllPresent = () => {
    const updated = {};
    students.forEach((s) => {
      updated[s.roll] = "Present";
    });
    setAttendance(updated);
    setSaveSuccess(false);
  };

  const markAllAbsent = () => {
    const updated = {};
    students.forEach((s) => {
      updated[s.roll] = "Absent";
    });
    setAttendance(updated);
    setSaveSuccess(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("http://localhost:5000/api/faculty/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department,
          semester,
          subject,
          date,
          attendance,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSaveMessage(data.message || `Recorded attendance for ${students.length} students on ${date}.`);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 5000);
      } else {
        alert(data.message || "Failed to save attendance.");
      }
    } catch (err) {
      alert("Error saving attendance: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetSession = async () => {
    if (window.confirm(`Are you sure you want to clear/reset all attendance entries for ${subject} on ${date}?`)) {
      try {
        const params = new URLSearchParams({ subject, date });
        const res = await fetch(`http://localhost:5000/api/faculty/attendance?${params.toString()}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message || "Session attendance cleared.");
          fetchRoster();
        } else {
          alert(data.message || "Failed to clear session.");
        }
      } catch (err) {
        alert("Error resetting session: " + err.message);
      }
    }
  };

  const handleExportAttendance = () => {
    const html = `<!DOCTYPE html><html><head><title>GTU Daily Attendance Register</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:8px;text-align:left;}th{background:#0f3460;color:#fff;}h2,h3{color:#0f3460;margin:4px 0;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Classroom Attendance Register — ${department}</h3><p><strong>Subject:</strong> ${subject} | <strong>Semester:</strong> ${semester} | <strong>Date:</strong> ${date}</p><p><strong>Faculty:</strong> Prof. Suhani Chauhan (Asst. Professor IT)</p><table><thead><tr><th>Enrollment</th><th>Student Name</th><th>Daily Status</th><th>Term Attendance</th><th>GTU 75% Standing</th></tr></thead><tbody>${students.map(s => {
      const isPres = attendance[s.roll] === "Present";
      const pct = Math.round(((s.attended + (isPres ? 1 : 0)) / (s.totalHeld + 1)) * 100);
      return `<tr><td>${s.roll}</td><td>${s.name}</td><td><strong>${attendance[s.roll] || "Present"}</strong></td><td>${pct}%</td><td>${pct >= 75 ? "Compliant" : "Detention Warning (<75%)"}</td></tr>`;
    }).join('')}</tbody></table></body></html>`;
    downloadBlob(`GTU_Attendance_${subject.slice(0, 8)}_${date}.html`, html);
  };

  const filteredStudents = students.filter(
    (s) =>
      (s.name && s.name.toLowerCase().includes(searchStudent.toLowerCase())) ||
      (s.roll && s.roll.includes(searchStudent))
  );

  const presentCount = Object.values(attendance).filter((s) => s === "Present").length;
  const absentCount = students.length - presentCount;

  return (
    <div className="faculty-attendance">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Classroom Attendance Management</h1>
          <span>Mark, verify, and synchronize daily lecture and laboratory attendance with GTU records.</span>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-outline-success rounded-pill px-3 fw-bold"
            onClick={handleExportAttendance}
          >
            <Download size={16} className="me-1 d-inline" /> Export Register PDF
          </button>

          <button
            type="button"
            className="btn btn-outline-primary rounded-pill px-3 fw-bold"
            onClick={markAllPresent}
          >
            <CheckCheck size={16} className="me-1 d-inline" /> Mark All Present
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary rounded-pill px-3 fw-bold"
            onClick={markAllAbsent}
          >
            <XCircle size={16} className="me-1 d-inline" /> Mark All Absent
          </button>

          <button
            type="button"
            className="btn btn-outline-danger rounded-pill px-3 fw-bold"
            onClick={handleResetSession}
            title="Clear and reset attendance for this lecture session"
          >
            <RotateCcw size={16} className="me-1 d-inline" /> Reset Session
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="alert alert-success d-flex align-items-center mb-4 shadow-sm">
          <CheckCircle2 size={24} className="me-2 flex-shrink-0 text-success" />
          <div>
            <strong>Attendance Recorded & Synchronized!</strong>
            <div className="small">
              {saveMessage || `Recorded ${presentCount} Present and ${absentCount} Absent for ${subject} on ${date}.`}
            </div>
          </div>
        </div>
      )}

      <div className="attendance-card">
        {/* FILTERS AND COURSE SELECTORS */}
        <div className="row g-3 mb-4 p-3 bg-light rounded-4 border">
          <div className="col-md-3">
            <label className="form-label fw-bold small">Department</label>
            <select
              className="form-select form-select-sm"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option>Information Technology</option>
              <option>Computer Engineering</option>
              <option>Artificial Intelligence & ML</option>
              <option>Mechanical Engineering</option>
              <option>Civil Engineering</option>
            </select>
          </div>

          <div className="col-md-2">
            <label className="form-label fw-bold small">Semester</label>
            <select
              className="form-select form-select-sm"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option>Semester 3</option>
              <option>Semester 5</option>
              <option>Semester 7</option>
              <option>Semester 1</option>
            </select>
          </div>

          <div className="col-md-4">
            <label className="form-label fw-bold small">Subject / GTU Code</label>
            <select
              className="form-select form-select-sm"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option>Advanced DBMS (3150710)</option>
              <option>Web Application Development (3150711)</option>
              <option>Computer Graphics (3150709)</option>
              <option>Information & Network Security (3170701)</option>
              <option>Analysis and Design of Algorithms (3140708)</option>
            </select>
          </div>

          <div className="col-md-3">
            <label className="form-label fw-bold small">Lecture Date</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        {/* QUICK STATS BAR & SEARCH */}
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <span className="badge bg-primary px-3 py-2 rounded-pill">
              <Users size={13} className="me-1 d-inline" /> Total: {students.length} Students
            </span>
            <span className="badge bg-success px-3 py-2 rounded-pill">Present: {presentCount}</span>
            <span className="badge bg-danger px-3 py-2 rounded-pill">Absent: {absentCount}</span>
            <span className="badge bg-light text-dark border px-3 py-2 rounded-pill">
              Session Rate: <strong>{students.length > 0 ? Math.round((presentCount / students.length) * 100) : 0}%</strong>
            </span>
          </div>

          <div className="d-flex align-items-center bg-light px-3 py-1 rounded-pill border" style={{ maxWidth: 300 }}>
            <Search size={15} className="text-muted me-2" />
            <input
              type="text"
              className="border-0 bg-transparent small w-100"
              style={{ outline: "none" }}
              placeholder="Search student or roll..."
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
            />
          </div>
        </div>

        {/* ATTENDANCE TABLE */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
            <p className="mt-2 text-muted fw-semibold">Loading student roster...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <Users size={40} className="mb-2 opacity-50" />
            <p className="fw-semibold mb-0">No students found matching your criteria.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Enrollment</th>
                  <th>Student Name</th>
                  <th>Cumulative %</th>
                  <th>GTU 75% Standing</th>
                  <th style={{ width: 220 }}>Status Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => {
                  const isPres = attendance[student.roll] === "Present";
                  const cumPct = Math.round(((student.attended + (isPres ? 1 : 0)) / (student.totalHeld + 1)) * 100);
                  const isWarning = cumPct < 75;

                  return (
                    <tr key={student.roll}>
                      <td><code>{student.roll}</code></td>
                      <td><strong>{student.name}</strong></td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <strong>{cumPct}%</strong>
                          <div className="progress flex-grow-1" style={{ height: 6, width: 60 }}>
                            <div
                              className={`progress-bar ${isWarning ? "bg-danger" : "bg-success"}`}
                              style={{ width: `${cumPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        {isWarning ? (
                          <span className="badge bg-danger-subtle text-danger fw-bold">
                            <AlertTriangle size={12} className="me-1 d-inline" /> At Risk (&lt;75%)
                          </span>
                        ) : (
                          <span className="badge bg-success-subtle text-success fw-bold">
                            ✓ Good Standing
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={
                            attendance[student.roll] === "Present"
                              ? "present active"
                              : "present"
                          }
                          onClick={() => handleAttendance(student.roll, "Present")}
                        >
                          Present
                        </button>

                        <button
                          type="button"
                          className={
                            attendance[student.roll] === "Absent"
                              ? "absent active"
                              : "absent"
                          }
                          onClick={() => handleAttendance(student.roll, "Absent")}
                        >
                          Absent
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleExportAttendance}
          >
            <Download size={16} className="me-1 d-inline" /> Download Attendance Statement
          </button>

          <button
            type="button"
            className="save-btn m-0"
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={18} />
            {saving ? "Saving..." : "Save Attendance & Sync with GTU"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default FacultyAttendance;
