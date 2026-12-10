import { useState, useEffect } from "react";
import "./FacultyMarks.css";
import {
  Save,
  Download,
  Award,
  CheckCircle2,
  AlertTriangle,
  Users,
  RotateCcw,
  PlusCircle,
  X,
  Search,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";

function getGradeInfo(marks) {
  const m = Number(marks);
  if (m >= 26) return { grade: "AA", gp: 10, remarks: "Outstanding" };
  if (m >= 24) return { grade: "AB", gp: 9, remarks: "Excellent" };
  if (m >= 21) return { grade: "BB", gp: 8, remarks: "Good" };
  if (m >= 18) return { grade: "BC", gp: 7, remarks: "Above Average" };
  if (m >= 15) return { grade: "CC", gp: 6, remarks: "Average" };
  if (m >= 12) return { grade: "CD", gp: 5, remarks: "Pass" };
  return { grade: "FF", gp: 0, remarks: "Remedial Needed" };
}

function FacultyMarks() {
  const [students, setStudents] = useState([]);
  const [semester, setSemester] = useState("Semester 5");
  const [course, setCourse] = useState("Advanced DBMS (3150710)");
  const [exam, setExam] = useState("Internal Mid-Semester");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newRoll, setNewRoll] = useState("");
  const [newName, setNewName] = useState("");
  const [newScore, setNewScore] = useState(25);

  const fetchMarks = () => {
    setLoading(true);
    setSaveSuccess(false);
    const params = new URLSearchParams({ semester, course, exam });

    fetch(`http://localhost:5000/api/faculty/marks?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.marks)) {
          setStudents(data.marks);
        }
      })
      .catch((err) => console.warn("Using fallback marks:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMarks();
  }, [semester, course, exam]);

  const handleMarksChange = (roll, val) => {
    const num = Math.min(30, Math.max(0, Number(val) || 0));
    setStudents(
      students.map((s) => {
        if (s.roll === roll) {
          const info = getGradeInfo(num);
          return { ...s, marks: num, grade: info.grade, gp: info.gp, remarks: info.remarks };
        }
        return s;
      })
    );
    setSaveSuccess(false);
  };

  const handleSaveMarks = async () => {
    setSaving(true);
    try {
      const res = await fetch("http://localhost:5000/api/faculty/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          semester,
          course,
          exam,
          marksList: students,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSaveMessage(data.message || `Updated marks for ${students.length} students in ${course}.`);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 5000);
      } else {
        alert(data.message || "Failed to save marks.");
      }
    } catch (err) {
      alert("Error saving marks: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetMarks = async () => {
    if (window.confirm(`Are you sure you want to clear/reset all marks for ${course} (${exam})?`)) {
      try {
        const params = new URLSearchParams({ course, exam });
        const res = await fetch(`http://localhost:5000/api/faculty/marks?${params.toString()}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message || "Marks successfully cleared.");
          fetchMarks();
        } else {
          alert(data.message || "Failed to reset marks.");
        }
      } catch (err) {
        alert("Error resetting marks: " + err.message);
      }
    }
  };

  const handleAddCustomStudent = (e) => {
    e.preventDefault();
    if (!newRoll || !newName) return;

    const info = getGradeInfo(newScore);
    const newStudent = {
      roll: newRoll,
      name: newName,
      marks: Number(newScore),
      maxMarks: 30,
      grade: info.grade,
      gp: info.gp,
      remarks: info.remarks,
    };

    setStudents([newStudent, ...students]);
    setShowAddStudentModal(false);
    setNewRoll("");
    setNewName("");
    setNewScore(25);
  };

  const handleExportMarks = () => {
    const html = `<!DOCTYPE html><html><head><title>Marks Statement - ${course}</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:8px;text-align:center;}th{background:#0f3460;color:#fff;}h2,h3{color:#0f3460;margin:4px 0;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Continuous Evaluation Marksheet — GTU Institute 009</h3><p><strong>Course:</strong> ${course} | <strong>Semester:</strong> ${semester} | <strong>Exam:</strong> ${exam}</p><table><thead><tr><th>Enrollment</th><th>Student Name</th><th>Marks (/30)</th><th>GTU Grade</th><th>Points</th><th>Remarks</th></tr></thead><tbody>${students.map(s => `<tr><td>${s.roll}</td><td>${s.name}</td><td><strong>${s.marks}</strong></td><td>${s.grade}</td><td>${s.gp}</td><td>${s.remarks}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob(`Marks_Statement_${course.substring(0, 15).replace(/\s+/g, '_')}_${semester}.html`, html);
  };

  const filteredStudents = students.filter(
    (s) =>
      (s.name && s.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.roll && s.roll.includes(searchQuery))
  );

  const totalMarks = students.reduce((acc, curr) => acc + Number(curr.marks || 0), 0);
  const avgMarks = students.length > 0 ? (totalMarks / students.length).toFixed(1) : "0.0";
  const passCount = students.filter((s) => Number(s.marks || 0) >= 12).length;

  return (
    <div className="faculty-marks-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Continuous Evaluation & Internal Marks</h1>
          <span>Enter, calculate, and submit GTU 30-mark mid-term and internal assessment scores.</span>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-outline-primary rounded-pill px-3 fw-bold"
            onClick={() => setShowAddStudentModal(true)}
          >
            <PlusCircle size={16} className="me-1 d-inline" /> Add Student Score
          </button>

          <button
            type="button"
            className="btn btn-outline-success rounded-pill px-3 fw-bold"
            onClick={handleExportMarks}
          >
            <Download size={16} className="me-1 d-inline" /> Export Marksheet
          </button>

          <button
            type="button"
            className="btn btn-outline-danger rounded-pill px-3 fw-bold"
            onClick={handleResetMarks}
            title="Reset/clear marks for this assessment"
          >
            <RotateCcw size={16} className="me-1 d-inline" /> Reset Marks
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="alert alert-success d-flex align-items-center mb-4 shadow-sm">
          <CheckCircle2 size={24} className="me-2 flex-shrink-0 text-success" />
          <div>
            <strong>Marks Saved & Synchronized Successfully!</strong>
            <div className="text-sm">
              {saveMessage || `Updated marks for ${students.length} students in ${course} (${exam}). Class Average: ${avgMarks}/30.`}
            </div>
          </div>
        </div>
      )}

      <div className="marks-card">
        {/* SELECTORS ROW */}
        <div className="row g-3 mb-4 p-3 bg-light rounded-3 border">
          <div className="col-md-3">
            <label className="form-label fw-semibold small">Semester</label>
            <select
              className="form-select form-select-sm"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option>Semester 1</option>
              <option>Semester 2</option>
              <option>Semester 3</option>
              <option>Semester 4</option>
              <option>Semester 5</option>
              <option>Semester 7</option>
            </select>
          </div>

          <div className="col-md-5">
            <label className="form-label fw-semibold small">Subject / Course</label>
            <select
              className="form-select form-select-sm"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            >
              <option>Advanced DBMS (3150710)</option>
              <option>Web Application Development (3150711)</option>
              <option>Computer Graphics (3150709)</option>
              <option>Data Science (3150713)</option>
              <option>Information & Network Security (3170701)</option>
            </select>
          </div>

          <div className="col-md-4">
            <label className="form-label fw-semibold small">Evaluation Component</label>
            <select
              className="form-select form-select-sm"
              value={exam}
              onChange={(e) => setExam(e.target.value)}
            >
              <option>Internal Mid-Semester Exam (Max 30)</option>
              <option>Continuous Internal Assessment (CIA-1)</option>
              <option>Continuous Internal Assessment (CIA-2)</option>
              <option>Practical Termwork & Lab Viva</option>
            </select>
          </div>
        </div>

        {/* STATS & SEARCH BAR */}
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Users size={18} className="text-primary" />
            <span className="fw-semibold">Enrolled: {students.length}</span>
            <span className="badge bg-success-subtle text-success border">Batch Average: {avgMarks} / 30</span>
            <span className="badge bg-primary-subtle text-primary border">Pass Rate: {students.length > 0 ? Math.round((passCount / students.length) * 100) : 0}%</span>
          </div>

          <div className="d-flex gap-2 align-items-center">
            <div className="d-flex align-items-center bg-light px-3 py-1 rounded-pill border" style={{ maxWidth: 260 }}>
              <Search size={14} className="text-muted me-2" />
              <input
                type="text"
                className="border-0 bg-transparent small w-100"
                style={{ outline: "none" }}
                placeholder="Search roll or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="save-btn border-0 m-0"
              onClick={handleSaveMarks}
              disabled={saving}
            >
              <Save size={18} />
              {saving ? "Saving..." : "Save Marks Statement"}
            </button>
          </div>
        </div>

        {/* MARKS TABLE */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
            <p className="mt-2 text-muted fw-semibold">Loading mark roster...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <Award size={40} className="mb-2 opacity-50" />
            <p className="fw-semibold mb-0">No student records found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Enrollment No</th>
                  <th>Student Name</th>
                  <th>Obtained Marks (Max 30)</th>
                  <th>GTU Grade</th>
                  <th>Grade Point</th>
                  <th>Remarks</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.roll}>
                    <td><code>{student.roll}</code></td>
                    <td><strong>{student.name}</strong></td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="30"
                        className="marks-input"
                        value={student.marks}
                        onChange={(e) => handleMarksChange(student.roll, e.target.value)}
                      />
                    </td>
                    <td>
                      <span className="grade-badge">{student.grade}</span>
                    </td>
                    <td><strong>{student.gp} / 10</strong></td>
                    <td>
                      <span className="text-muted small">
                        {student.remarks || (student.marks >= 24 ? "Excellent" : student.marks >= 18 ? "Good" : "Needs Revision")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD STUDENT SCORE MODAL */}
      {showAddStudentModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 500 }}>
            <div className="profile-modal-header">
              <h2>Add Student Evaluation Score</h2>
              <button className="close-btn" onClick={() => setShowAddStudentModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddCustomStudent} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Student Enrollment Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. 240090116045"
                  value={newRoll}
                  onChange={(e) => setNewRoll(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small">Student Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Harshil Shah"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small">Obtained Marks (out of 30)</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  className="form-control"
                  value={newScore}
                  onChange={(e) => setNewScore(e.target.value)}
                  required
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddStudentModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Add Score to Marksheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyMarks;
