import { useState, useEffect } from "react";
import "./FacultyAssignments.css";
import {
  FileText,
  PlusCircle,
  CalendarDays,
  Users,
  CheckCircle2,
  X,
  Upload,
  Eye,
  Award,
  Search,
  Download,
  Check,
  Edit,
  Trash2,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";

function FacultyAssignments() {
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [selectedSubmissions, setSelectedSubmissions] = useState(null);
  const [gradingSubmission, setGradingSubmission] = useState(null);

  // New assignment form state
  const [newTitle, setNewTitle] = useState("");
  const [newCourse, setNewCourse] = useState("Advanced DBMS");
  const [newDueDate, setNewDueDate] = useState("");
  const [newMarks, setNewMarks] = useState("30 Marks");
  const [newDescription, setNewDescription] = useState("");

  // Grade form state
  const [gradeScore, setGradeScore] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");

  const courseOptions = ["All", "Advanced DBMS", "Computer Graphics", "Software Engineering", "Web Application Development"];

  const fetchAssignments = () => {
    setLoading(true);
    fetch("http://localhost:5000/api/faculty/assignments")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.assignments)) {
          setAssignmentsList(data.assignments);
        }
      })
      .catch((err) => console.warn("Using fallback assignments:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const filteredAssignments = assignmentsList.filter((assignment) => {
    const matchesCourse =
      selectedCourseFilter === "All" || assignment.course === selectedCourseFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (assignment.title && assignment.title.toLowerCase().includes(q)) ||
      (assignment.course && assignment.course.toLowerCase().includes(q));

    return matchesCourse && matchesSearch;
  });

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDueDate) return;

    try {
      const res = await fetch("http://localhost:5000/api/faculty/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          course: newCourse,
          dueDate: newDueDate,
          marks: newMarks,
          description: newDescription,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Assignment published successfully!");
        setShowCreateModal(false);
        setNewTitle("");
        setNewDescription("");
        fetchAssignments();
      } else {
        alert(data.message || "Failed to create assignment");
      }
    } catch (err) {
      alert("Error creating assignment: " + err.message);
    }
  };

  const handleOpenEdit = (assignment) => {
    setEditingAssignment({
      ...assignment,
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingAssignment) return;

    try {
      const id = editingAssignment.id || editingAssignment.assignmentId;
      const res = await fetch(`http://localhost:5000/api/faculty/assignments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingAssignment),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Assignment updated successfully!");
        setShowEditModal(false);
        setEditingAssignment(null);
        fetchAssignments();
      } else {
        alert(data.message || "Failed to update assignment");
      }
    } catch (err) {
      alert("Error updating assignment: " + err.message);
    }
  };

  const handleDeleteAssignment = async (assignment) => {
    const id = assignment.id || assignment.assignmentId;
    if (window.confirm(`Are you sure you want to delete assignment "${assignment.title}"?`)) {
      try {
        const res = await fetch(`http://localhost:5000/api/faculty/assignments/${id}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message || "Assignment removed successfully!");
          fetchAssignments();
        } else {
          alert(data.message || "Failed to delete assignment");
        }
      } catch (err) {
        alert("Error deleting assignment: " + err.message);
      }
    }
  };

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!gradeScore || !gradingSubmission) return;

    try {
      const asgId = selectedSubmissions.id || selectedSubmissions.assignmentId;
      const res = await fetch(`http://localhost:5000/api/faculty/assignments/${asgId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marks: Number(gradeScore),
          feedback: gradeFeedback,
          studentEnrollment: gradingSubmission.roll,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Submission graded and recorded!");
        // Update local submission list
        if (selectedSubmissions && selectedSubmissions.submissionsList) {
          selectedSubmissions.submissionsList = selectedSubmissions.submissionsList.map((sub) =>
            sub.roll === gradingSubmission.roll
              ? { ...sub, grade: `${gradeScore}/30`, feedback: gradeFeedback, status: "Graded" }
              : sub
          );
        }
        setGradingSubmission(null);
        setGradeScore("");
        setGradeFeedback("");
        fetchAssignments();
      } else {
        alert(data.message || "Failed to save grade");
      }
    } catch (err) {
      alert("Error grading submission: " + err.message);
    }
  };

  const handleExportEvaluation = (assignment) => {
    const subs = assignment.submissionsList || [];
    const html = `<!DOCTYPE html><html><head><title>Continuous Evaluation Marksheet</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:8px;text-align:left;}th{background:#0f3460;color:#fff;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Coursework Evaluation Statement: ${assignment.title}</h3><p><strong>Course:</strong> ${assignment.course} | <strong>Due Date:</strong> ${assignment.dueDate} | <strong>Max Marks:</strong> ${assignment.marks}</p><table><thead><tr><th>Enrollment</th><th>Student Name</th><th>Submitted File</th><th>Grade / Marks</th><th>Feedback</th><th>Status</th></tr></thead><tbody>${subs.map(s => `<tr><td>${s.roll}</td><td>${s.name}</td><td>${s.file}</td><td>${s.grade}</td><td>${s.feedback || "—"}</td><td>${s.status}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob(`Evaluation_${assignment.course.replace(/\s+/g, "_")}.html`, html);
  };

  return (
    <div className="faculty-assignments">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Coursework & Assignment Desk</h1>
          <span>Create coursework, publish problem sets, review submissions, and enter GTU continuous evaluation marks.</span>
        </div>

        <button
          type="button"
          className="create-btn border-0"
          onClick={() => setShowCreateModal(true)}
        >
          <PlusCircle size={18} /> Create New Assignment
        </button>
      </div>

      {/* FILTER AND SEARCH TOOLBAR */}
      <div className="bg-white p-3 rounded-4 border shadow-sm mb-4 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
        <div className="d-flex align-items-center bg-light px-3 py-2 rounded-pill border w-100" style={{ maxWidth: 420 }}>
          <Search size={18} className="text-muted me-2" />
          <input
            type="text"
            className="border-0 bg-transparent w-100"
            style={{ outline: "none" }}
            placeholder="Search assignments by title or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {courseOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`btn btn-sm px-3 rounded-pill fw-semibold ${
                selectedCourseFilter === opt ? "btn-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setSelectedCourseFilter(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* ASSIGNMENTS GRID */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="mt-2 text-muted fw-semibold">Loading assignments desk...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-4 border text-muted">
          <FileText size={48} className="mb-2 opacity-50" />
          <p className="fw-semibold mb-0">No assignments match your filter.</p>
        </div>
      ) : (
        <div className="assignment-grid">
          {filteredAssignments.map((assignment) => (
            <div className="assignment-card" key={assignment.id || assignment.assignmentId}>
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div className="assignment-icon">
                  <FileText size={28} />
                </div>

                {/* Edit & Delete Action Buttons */}
                <div className="d-flex gap-1">
                  <button
                    type="button"
                    className="course-icon-btn edit-course-btn"
                    onClick={() => handleOpenEdit(assignment)}
                    title="Edit Assignment"
                  >
                    <Edit size={15} />
                  </button>
                  <button
                    type="button"
                    className="course-icon-btn delete-course-btn"
                    onClick={() => handleDeleteAssignment(assignment)}
                    title="Delete Assignment"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <h2>{assignment.title}</h2>
              <p className="course">{assignment.course} · <strong>{assignment.marks}</strong></p>

              <div className="assignment-info">
                <div>
                  <CalendarDays size={18} />
                  <span>Due: {assignment.dueDate}</span>
                </div>

                <div>
                  <Users size={18} />
                  <span>
                    {assignment.submissions || 0} / {assignment.totalStudents || 68} Submitted ({Math.round(((assignment.submissions || 0) / (assignment.totalStudents || 68)) * 100)}%)
                  </span>
                </div>
              </div>

              <span
                className={
                  assignment.status === "Active"
                    ? "status active"
                    : "status completed"
                }
              >
                {assignment.status || "Active"}
              </span>

              <div className="d-flex gap-2 mt-3 w-100">
                <button
                  type="button"
                  className="view-btn border-0 flex-grow-1"
                  onClick={() => setSelectedSubmissions(assignment)}
                >
                  <Eye size={15} className="me-1 d-inline" /> Submissions ({assignment.submissions || 0})
                </button>

                <button
                  type="button"
                  className="btn btn-outline-success btn-sm rounded-3 px-3"
                  onClick={() => handleExportEvaluation(assignment)}
                  title="Export Continuous Evaluation Marksheet"
                >
                  <Download size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE ASSIGNMENT MODAL */}
      {showCreateModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>Publish New Coursework Assignment</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Assignment Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Lab Exercise 4: React Router & State Management"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Subject / Course</label>
                  <select
                    className="form-select"
                    value={newCourse}
                    onChange={(e) => setNewCourse(e.target.value)}
                  >
                    <option>Advanced DBMS</option>
                    <option>Web Application Development</option>
                    <option>Computer Graphics</option>
                    <option>Software Engineering</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Due Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small">Maximum Evaluation Marks</label>
                <select
                  className="form-select"
                  value={newMarks}
                  onChange={(e) => setNewMarks(e.target.value)}
                >
                  <option>30 Marks</option>
                  <option>25 Marks</option>
                  <option>20 Marks</option>
                  <option>50 Marks</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small">Problem Statement & Guidelines</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Enter problem requirements, submission format, and GTU rubrics..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Publish Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ASSIGNMENT MODAL */}
      {showEditModal && editingAssignment && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>Edit Assignment: {editingAssignment.title}</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Assignment Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingAssignment.title}
                  onChange={(e) => setEditingAssignment({ ...editingAssignment, title: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Subject / Course</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingAssignment.course}
                    onChange={(e) => setEditingAssignment({ ...editingAssignment, course: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Due Date</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingAssignment.dueDate}
                    onChange={(e) => setEditingAssignment({ ...editingAssignment, dueDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Evaluation Marks</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingAssignment.marks}
                    onChange={(e) => setEditingAssignment({ ...editingAssignment, marks: e.target.value })}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Status</label>
                  <select
                    className="form-select"
                    value={editingAssignment.status || "Active"}
                    onChange={(e) => setEditingAssignment({ ...editingAssignment, status: e.target.value })}
                  >
                    <option>Active</option>
                    <option>Completed</option>
                    <option>Closed</option>
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small">Problem Statement & Guidelines</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={editingAssignment.description || ""}
                  onChange={(e) => setEditingAssignment({ ...editingAssignment, description: e.target.value })}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW SUBMISSIONS MODAL */}
      {selectedSubmissions && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 720 }}>
            <div className="profile-modal-header">
              <div>
                <h2>Submissions — {selectedSubmissions.title}</h2>
                <small className="text-muted">{selectedSubmissions.course} · Due: {selectedSubmissions.dueDate}</small>
              </div>
              <button className="close-btn" onClick={() => setSelectedSubmissions(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <div className="table-responsive" style={{ maxHeight: 380, overflowY: "auto" }}>
                <table className="table table-hover align-middle">
                  <thead className="table-light sticky-top">
                    <tr>
                      <th>Enrollment</th>
                      <th>Student Name</th>
                      <th>Submitted File</th>
                      <th>Score</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedSubmissions.submissionsList && selectedSubmissions.submissionsList.length > 0) ? (
                      selectedSubmissions.submissionsList.map((sub) => (
                        <tr key={sub.roll}>
                          <td><code>{sub.roll}</code></td>
                          <td><strong>{sub.name}</strong></td>
                          <td><span className="small text-truncate d-inline-block" style={{ maxWidth: 140 }}>{sub.file}</span></td>
                          <td><span className="badge bg-light text-dark border">{sub.grade}</span></td>
                          <td>
                            <span className={`badge ${sub.status === "Graded" ? "bg-success" : "bg-warning text-dark"}`}>
                              {sub.status}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {
                                setGradingSubmission(sub);
                                setGradeScore(sub.grade !== "Pending" ? sub.grade.split("/")[0] : "");
                                setGradeFeedback(sub.feedback || "");
                              }}
                            >
                              Grade
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center py-4 text-muted">
                          No student submissions received yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* GRADING INLINE DRAWER */}
              {gradingSubmission && (
                <form onSubmit={handleSaveGrade} className="mt-3 p-3 bg-light rounded-3 border">
                  <h6 className="fw-bold mb-2">Evaluating: {gradingSubmission.name} ({gradingSubmission.roll})</h6>
                  <div className="row g-2 mb-2">
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">Marks (out of 30)</label>
                      <input
                        type="number"
                        min="0"
                        max="30"
                        className="form-control form-control-sm"
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label small fw-bold">Constructive Feedback</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="e.g. Well-structured proof with complete normalization steps."
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setGradingSubmission(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm btn-success fw-bold">
                      Save & Sync Grade
                    </button>
                  </div>
                </form>
              )}

              <div className="d-flex justify-content-end mt-4">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedSubmissions(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyAssignments;
