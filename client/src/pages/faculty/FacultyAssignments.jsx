import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Users,
  CalendarDays,
  PlusCircle,
  Search,
  Eye,
  Download,
  Edit,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./FacultyAssignments.css";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toIsoDateInput(rawDate) {
  const str = String(rawDate || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function FacultyAssignments() {
  const navigate = useNavigate();

  const [assignmentsList, setAssignmentsList] = useState([]);
  const [courseOptions, setCourseOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const [selectedCourseCode, setSelectedCourseCode] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createSaving, setCreateSaving] = useState(false);
  const [createError, setCreateError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newCourseCode, setNewCourseCode] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [newMaxMarks, setNewMaxMarks] = useState(30);
  const [newDescription, setNewDescription] = useState("");

  // Edit modal state
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Submissions & Grading modal state
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissionsError, setSubmissionsError] = useState("");
  const [gradingSubmission, setGradingSubmission] = useState(null);
  const [gradeScore, setGradeScore] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");
  const [gradeSaving, setGradeSaving] = useState(false);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("faculty_profile");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchData = useCallback(async () => {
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

    setLoading(true);
    setPageError("");

    try {
      const [optRes, asgRes] = await Promise.all([
        fetch(`${API_BASE_URL}/faculty/options`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/faculty/assignments`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (
        optRes.status === 401 ||
        optRes.status === 403 ||
        asgRes.status === 401 ||
        asgRes.status === 403
      ) {
        handleUnauthorized();
        return;
      }

      const optData = await optRes.json();
      const asgData = await asgRes.json();

      if (!optRes.ok || !optData?.success) {
        throw new Error(optData?.message || "Failed to load faculty course options.");
      }
      if (!asgRes.ok || !asgData?.success || !Array.isArray(asgData.assignments)) {
        throw new Error(asgData?.message || "Failed to load assignments.");
      }

      const courses = Array.isArray(optData.courses) ? optData.courses : [];
      setCourseOptions(courses);
      setNewCourseCode((prev) => (prev && courses.some((c) => c.id === prev) ? prev : courses[0]?.id || ""));
      setAssignmentsList(asgData.assignments);

      setSelectedAssignment((prev) => {
        if (!prev) return null;
        return (
          asgData.assignments.find(
            (a) => (a.assignmentId || a.id) === (prev.assignmentId || prev.id)
          ) || null
        );
      });
    } catch (err) {
      setPageError(err.message || "Unable to connect to campus server.");
      setAssignmentsList([]);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (showCreateModal && !createSaving) setShowCreateModal(false);
      else if (editingAssignment && !editSaving) setEditingAssignment(null);
      else if (selectedAssignment && !gradeSaving) {
        setSelectedAssignment(null);
        setGradingSubmission(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCreateModal, createSaving, editingAssignment, editSaving, selectedAssignment, gradeSaving]);

  const filteredAssignments = assignmentsList.filter((assignment) => {
    const matchesCourse =
      selectedCourseCode === "All" ||
      String(assignment.courseCode || "") === String(selectedCourseCode);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      String(assignment.title || "").toLowerCase().includes(q) ||
      String(assignment.course || "").toLowerCase().includes(q) ||
      String(assignment.courseCode || "").toLowerCase().includes(q);
    return matchesCourse && matchesSearch;
  });

  const handleOpenCreateModal = () => {
    setCreateError("");
    setNewTitle("");
    setNewDueDate("");
    setNewMaxMarks(30);
    setNewDescription("");
    if (courseOptions[0]?.id) setNewCourseCode(courseOptions[0].id);
    setShowCreateModal(true);
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (createSaving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setCreateSaving(true);
    setCreateError("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/assignments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          courseCode: newCourseCode,
          dueDate: newDueDate,
          maxMarks: Number(newMaxMarks),
          description: newDescription.trim(),
        }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to create assignment.");
      }

      setShowCreateModal(false);
      setStatusMessage(data.message || "Assignment published successfully.");
      setTimeout(() => setStatusMessage(""), 4500);
      await fetchData();
    } catch (err) {
      setCreateError(err.message || "Error creating assignment.");
    } finally {
      setCreateSaving(false);
    }
  };

  const handleOpenEdit = (assignment) => {
    setEditError("");
    setEditingAssignment({
      id: assignment.assignmentId || assignment.id,
      title: assignment.title || "",
      course: assignment.course || "",
      courseCode: assignment.courseCode || "",
      dueDate: toIsoDateInput(assignment.dueDate),
      maxMarks: Number(assignment.maxMarks) || 30,
      status: assignment.status || "Active",
      description: assignment.description || "",
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingAssignment || editSaving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setEditSaving(true);
    setEditError("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/assignments/${encodeURIComponent(editingAssignment.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: editingAssignment.title,
            dueDate: editingAssignment.dueDate,
            maxMarks: Number(editingAssignment.maxMarks),
            status: editingAssignment.status,
            description: editingAssignment.description,
          }),
        }
      );

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update assignment.");
      }

      setEditingAssignment(null);
      setStatusMessage(data.message || "Assignment updated successfully.");
      setTimeout(() => setStatusMessage(""), 4500);
      await fetchData();
    } catch (err) {
      setEditError(err.message || "Error updating assignment.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteAssignment = async (assignment) => {
    const id = assignment.assignmentId || assignment.id;
    if (!window.confirm(`Are you sure you want to delete "${assignment.title}"?`)) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/assignments/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete assignment.");
      }

      setStatusMessage(data.message || "Assignment removed.");
      setTimeout(() => setStatusMessage(""), 4500);
      await fetchData();
    } catch (err) {
      setPageError(err.message || "Error deleting assignment.");
    }
  };

  const handleAccessSubmissionFile = async (sub, { inline = false } = {}) => {
    if (!selectedAssignment) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setSubmissionsError("");
    const asgId = selectedAssignment.assignmentId || selectedAssignment.id;

    try {
      const url = `${API_BASE_URL}/faculty/assignments/${encodeURIComponent(
        asgId
      )}/submissions/${encodeURIComponent(sub.roll)}/file${inline ? "?inline=1" : ""}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Unable to access submitted file.");
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      if (inline) {
        window.open(blobUrl, "_blank", "noopener,noreferrer");
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      } else {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = sub.file || `${sub.roll}_submission`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(blobUrl);
      }
    } catch (err) {
      setSubmissionsError(err.message || "Could not open submitted file.");
    }
  };

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!selectedAssignment || !gradingSubmission || gradeSaving) return;

    const maxMarks = Number(selectedAssignment.maxMarks) || 30;
    const score = Number(gradeScore);
    if (
      gradeScore === "" ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > maxMarks
    ) {
      setSubmissionsError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setGradeSaving(true);
    setSubmissionsError("");

    try {
      const asgId = selectedAssignment.assignmentId || selectedAssignment.id;
      const res = await fetch(
        `${API_BASE_URL}/faculty/assignments/${encodeURIComponent(asgId)}/grade`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            marks: score,
            feedback: gradeFeedback,
            studentEnrollment: gradingSubmission.roll,
          }),
        }
      );

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to save grade.");
      }

      setGradingSubmission(null);
      setGradeScore("");
      setGradeFeedback("");
      setStatusMessage(data.message || "Grade saved successfully.");
      setTimeout(() => setStatusMessage(""), 4500);
      await fetchData();
    } catch (err) {
      setSubmissionsError(err.message || "Error saving grade.");
    } finally {
      setGradeSaving(false);
    }
  };

  const handleDownloadReport = (assignment) => {
    const subs = assignment.submissionsList || [];
    const rowsHtml = subs
      .map(
        (s) => `<tr>
          <td>${escapeHtml(s.roll)}</td>
          <td>${escapeHtml(s.name)}</td>
          <td>${escapeHtml(s.file || "-")}</td>
          <td>${escapeHtml(s.grade || "Pending")}</td>
          <td>${escapeHtml(s.feedback || "-")}</td>
          <td>${escapeHtml(s.status || "Submitted")}</td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Assignment Report - ${escapeHtml(assignment.title)}</title>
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
  <h3>Coursework Evaluation Report (Internal): ${escapeHtml(assignment.title)}</h3>
  <p><strong>Course:</strong> ${escapeHtml(assignment.course)} | <strong>Due Date:</strong> ${escapeHtml(assignment.dueDate)} | <strong>Max Marks:</strong> ${escapeHtml(assignment.maxMarks)}</p>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Student Name</th>
        <th>Submitted File</th>
        <th>Marks / Grade</th>
        <th>Feedback</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

    const safeCourse = String(assignment.courseCode || assignment.course || "course").replace(
      /[^a-zA-Z0-9_-]/g,
      "_"
    );
    downloadBlob(`Assignment_Report_${safeCourse}.html`, html);
  };

  if (loading) {
    return (
      <div className="fasg-page">
        <div className="fasg-state" role="status" aria-live="polite">
          <div className="fasg-spinner" aria-hidden="true" />
          <h2>Loading Assignments Desk</h2>
          <p>Retrieving assignments and student submissions for your courses...</p>
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="fasg-page">
        <div className="fasg-state fasg-state--error" role="alert">
          <AlertCircle size={32} className="fasg-state-icon--error" />
          <h2>Could not load assignments</h2>
          <p>{pageError}</p>
          <button type="button" className="fasg-btn fasg-btn--primary" onClick={fetchData}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fasg-page">
      <header className="fasg-header">
        <div>
          <p className="fasg-kicker">FACULTY PORTAL</p>
          <h1>Coursework &amp; Assignment Desk</h1>
          <p className="fasg-subtitle">
            Publish assignments, review student files, and record internal evaluation marks.
          </p>
        </div>

        <button
          type="button"
          className="fasg-btn fasg-btn--primary"
          onClick={handleOpenCreateModal}
          disabled={courseOptions.length === 0}
        >
          <PlusCircle size={17} aria-hidden="true" />
          <span>Create New Assignment</span>
        </button>
      </header>

      {statusMessage && (
        <div className="fasg-banner fasg-banner--success" role="status">
          <CheckCircle2 size={18} />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* FILTER & SEARCH */}
      <div className="fasg-toolbar">
        <div className="fasg-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search assignments by title or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search assignments"
          />
        </div>

        <div className="fasg-filter-chips">
          <button
            type="button"
            className={`fasg-chip ${selectedCourseCode === "All" ? "fasg-chip--active" : ""}`}
            onClick={() => setSelectedCourseCode("All")}
          >
            All Courses
          </button>
          {courseOptions.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`fasg-chip ${
                selectedCourseCode === c.id ? "fasg-chip--active" : ""
              }`}
              onClick={() => setSelectedCourseCode(c.id)}
            >
              {c.name} ({c.code})
            </button>
          ))}
        </div>
      </div>

      {/* GRID */}
      {filteredAssignments.length === 0 ? (
        <div className="fasg-state">
          <FileText size={36} className="fasg-state-icon--muted" />
          <h2>No assignments found</h2>
          <p>
            {courseOptions.length === 0
              ? "No courses are assigned to your account yet."
              : "Create an assignment or adjust your course filter."}
          </p>
        </div>
      ) : (
        <div className="fasg-grid">
          {filteredAssignments.map((assignment) => {
            const subCount = Number(assignment.submissions ?? 0);
            const totalEnrolled = Number(assignment.totalStudents ?? 0);
            const pct =
              totalEnrolled > 0
                ? Math.min(100, Math.round((subCount / totalEnrolled) * 100))
                : 0;

            return (
              <article
                className="fasg-card"
                key={assignment.assignmentId || assignment.id}
              >
                <div className="fasg-card-top">
                  <div className="fasg-icon-box" aria-hidden="true">
                    <FileText size={24} />
                  </div>
                  <div className="fasg-card-tools">
                    <button
                      type="button"
                      className="fasg-icon-btn"
                      onClick={() => handleOpenEdit(assignment)}
                      title="Edit Assignment"
                      aria-label={`Edit ${assignment.title}`}
                    >
                      <Edit size={15} />
                    </button>
                    <button
                      type="button"
                      className="fasg-icon-btn fasg-icon-btn--danger"
                      onClick={() => handleDeleteAssignment(assignment)}
                      title="Delete Assignment"
                      aria-label={`Delete ${assignment.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <h2>{assignment.title}</h2>
                <p className="fasg-course-label">
                  {assignment.course} · Max {assignment.maxMarks} Marks
                </p>

                <div className="fasg-meta-list">
                  <div>
                    <CalendarDays size={16} aria-hidden="true" />
                    <span>Due: {assignment.dueDate || "Not set"}</span>
                  </div>
                  <div>
                    <Users size={16} aria-hidden="true" />
                    <span>
                      {subCount} / {totalEnrolled} Submitted ({pct}%)
                    </span>
                  </div>
                </div>

                <span
                  className={`fasg-status-pill ${
                    assignment.status === "Active"
                      ? "fasg-status-pill--active"
                      : "fasg-status-pill--closed"
                  }`}
                >
                  {assignment.status || "Active"}
                </span>

                <div className="fasg-card-actions">
                  <button
                    type="button"
                    className="fasg-btn fasg-btn--primary fasg-btn--full"
                    onClick={() => {
                      setSubmissionsError("");
                      setGradingSubmission(null);
                      setSelectedAssignment(assignment);
                    }}
                  >
                    <Eye size={15} aria-hidden="true" />
                    <span>Submissions ({subCount})</span>
                  </button>

                  <button
                    type="button"
                    className="fasg-btn fasg-btn--secondary"
                    onClick={() => handleDownloadReport(assignment)}
                  >
                    <Download size={15} aria-hidden="true" />
                    <span>Download Report</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div
          className="fasg-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fasg-create-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !createSaving) setShowCreateModal(false);
          }}
        >
          <div className="fasg-modal">
            <div className="fasg-modal-header">
              <h2 id="fasg-create-title">Create New Assignment</h2>
              <button
                type="button"
                className="fasg-close-btn"
                onClick={() => !createSaving && setShowCreateModal(false)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="fasg-modal-body">
              {createError && (
                <div className="fasg-banner fasg-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{createError}</span>
                </div>
              )}

              <div className="fasg-field">
                <label htmlFor="fasg-create-title-inp">Assignment Title</label>
                <input
                  id="fasg-create-title-inp"
                  type="text"
                  placeholder="e.g. Lab Exercise 4: Normalization"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div className="fasg-form-row">
                <div className="fasg-field">
                  <label htmlFor="fasg-create-course">Assigned Course</label>
                  <select
                    id="fasg-create-course"
                    value={newCourseCode}
                    onChange={(e) => setNewCourseCode(e.target.value)}
                    required
                  >
                    {courseOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fasg-field">
                  <label htmlFor="fasg-create-date">Due Date</label>
                  <input
                    id="fasg-create-date"
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="fasg-field">
                <label htmlFor="fasg-create-marks">Maximum Marks (Internal)</label>
                <input
                  id="fasg-create-marks"
                  type="number"
                  min={1}
                  max={200}
                  value={newMaxMarks}
                  onChange={(e) => setNewMaxMarks(e.target.value)}
                  required
                />
              </div>

              <div className="fasg-field">
                <label htmlFor="fasg-create-desc">Problem Statement &amp; Guidelines</label>
                <textarea
                  id="fasg-create-desc"
                  rows={3}
                  placeholder="Enter instructions and evaluation criteria..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>

              <div className="fasg-modal-footer">
                <button
                  type="button"
                  className="fasg-btn fasg-btn--secondary"
                  onClick={() => setShowCreateModal(false)}
                  disabled={createSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="fasg-btn fasg-btn--primary"
                  disabled={createSaving}
                >
                  {createSaving ? "Publishing..." : "Publish Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingAssignment && (
        <div
          className="fasg-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fasg-edit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !editSaving) setEditingAssignment(null);
          }}
        >
          <div className="fasg-modal">
            <div className="fasg-modal-header">
              <h2 id="fasg-edit-title">Edit Assignment</h2>
              <button
                type="button"
                className="fasg-close-btn"
                onClick={() => !editSaving && setEditingAssignment(null)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="fasg-modal-body">
              {editError && (
                <div className="fasg-banner fasg-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="fasg-field">
                <label htmlFor="fasg-edit-title-inp">Assignment Title</label>
                <input
                  id="fasg-edit-title-inp"
                  type="text"
                  value={editingAssignment.title}
                  onChange={(e) =>
                    setEditingAssignment({ ...editingAssignment, title: e.target.value })
                  }
                  required
                />
              </div>

              <div className="fasg-form-row">
                <div className="fasg-field">
                  <label htmlFor="fasg-edit-course">Course</label>
                  <input
                    id="fasg-edit-course"
                    type="text"
                    value={editingAssignment.course}
                    readOnly
                  />
                </div>

                <div className="fasg-field">
                  <label htmlFor="fasg-edit-date">Due Date</label>
                  <input
                    id="fasg-edit-date"
                    type="date"
                    value={editingAssignment.dueDate}
                    onChange={(e) =>
                      setEditingAssignment({ ...editingAssignment, dueDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="fasg-form-row">
                <div className="fasg-field">
                  <label htmlFor="fasg-edit-marks">Maximum Marks</label>
                  <input
                    id="fasg-edit-marks"
                    type="number"
                    min={1}
                    max={200}
                    value={editingAssignment.maxMarks}
                    onChange={(e) =>
                      setEditingAssignment({ ...editingAssignment, maxMarks: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="fasg-field">
                  <label htmlFor="fasg-edit-status">Status</label>
                  <select
                    id="fasg-edit-status"
                    value={editingAssignment.status}
                    onChange={(e) =>
                      setEditingAssignment({ ...editingAssignment, status: e.target.value })
                    }
                  >
                    <option>Active</option>
                    <option>Completed</option>
                    <option>Closed</option>
                  </select>
                </div>
              </div>

              <div className="fasg-field">
                <label htmlFor="fasg-edit-desc">Problem Statement &amp; Guidelines</label>
                <textarea
                  id="fasg-edit-desc"
                  rows={3}
                  value={editingAssignment.description}
                  onChange={(e) =>
                    setEditingAssignment({ ...editingAssignment, description: e.target.value })
                  }
                />
              </div>

              <div className="fasg-modal-footer">
                <button
                  type="button"
                  className="fasg-btn fasg-btn--secondary"
                  onClick={() => setEditingAssignment(null)}
                  disabled={editSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="fasg-btn fasg-btn--primary" disabled={editSaving}>
                  {editSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUBMISSIONS & GRADING MODAL */}
      {selectedAssignment && (
        <div
          className="fasg-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fasg-subs-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !gradeSaving) {
              setSelectedAssignment(null);
              setGradingSubmission(null);
            }
          }}
        >
          <div className="fasg-modal fasg-modal--wide">
            <div className="fasg-modal-header">
              <div>
                <h2 id="fasg-subs-title">Submissions — {selectedAssignment.title}</h2>
                <p>
                  {selectedAssignment.course} · Due: {selectedAssignment.dueDate} · Max:{" "}
                  {selectedAssignment.maxMarks} Marks
                </p>
              </div>
              <button
                type="button"
                className="fasg-close-btn"
                onClick={() => {
                  if (!gradeSaving) {
                    setSelectedAssignment(null);
                    setGradingSubmission(null);
                  }
                }}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="fasg-modal-body">
              {submissionsError && (
                <div className="fasg-banner fasg-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{submissionsError}</span>
                </div>
              )}

              <div className="fasg-table-wrap">
                <table className="fasg-table">
                  <thead>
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
                    {selectedAssignment.submissionsList?.length > 0 ? (
                      selectedAssignment.submissionsList.map((sub) => (
                        <tr key={sub.roll}>
                          <td>
                            <code>{sub.roll}</code>
                          </td>
                          <td>
                            <strong>{sub.name}</strong>
                          </td>
                          <td>
                            <div className="fasg-file-cell">
                              <span title={sub.file}>{sub.file || "-"}</span>
                              {sub.hasFile && (
                                <div className="fasg-file-actions">
                                  <button
                                    type="button"
                                    className="fasg-mini-btn"
                                    onClick={() =>
                                      handleAccessSubmissionFile(sub, { inline: true })
                                    }
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    className="fasg-mini-btn"
                                    onClick={() =>
                                      handleAccessSubmissionFile(sub, { inline: false })
                                    }
                                  >
                                    Download
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                          <td>{sub.grade || "Pending"}</td>
                          <td>
                            <span
                              className={`fasg-sub-pill ${
                                sub.status === "Graded"
                                  ? "fasg-sub-pill--graded"
                                  : "fasg-sub-pill--submitted"
                              }`}
                            >
                              {sub.status}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="fasg-btn fasg-btn--secondary fasg-btn--sm"
                              onClick={() => {
                                setSubmissionsError("");
                                setGradingSubmission(sub);
                                setGradeScore(
                                  sub.marksObtained !== null && sub.marksObtained !== undefined
                                    ? String(sub.marksObtained)
                                    : sub.grade && sub.grade !== "Pending"
                                      ? sub.grade.split("/")[0]
                                      : ""
                                );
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
                        <td colSpan={6} className="fasg-empty-cell">
                          No student submissions received yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {gradingSubmission && (
                <form onSubmit={handleSaveGrade} className="fasg-grade-box">
                  <h3>
                    Grading: {gradingSubmission.name} ({gradingSubmission.roll})
                  </h3>
                  <div className="fasg-form-row">
                    <div className="fasg-field">
                      <label htmlFor="fasg-grade-score">
                        Marks (out of {selectedAssignment.maxMarks})
                      </label>
                      <input
                        id="fasg-grade-score"
                        type="number"
                        min={0}
                        max={selectedAssignment.maxMarks}
                        step="1"
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        required
                      />
                    </div>
                    <div className="fasg-field">
                      <label htmlFor="fasg-grade-feedback">Feedback</label>
                      <input
                        id="fasg-grade-feedback"
                        type="text"
                        placeholder="Optional comments for the student..."
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="fasg-modal-footer">
                    <button
                      type="button"
                      className="fasg-btn fasg-btn--secondary fasg-btn--sm"
                      onClick={() => setGradingSubmission(null)}
                      disabled={gradeSaving}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="fasg-btn fasg-btn--primary fasg-btn--sm"
                      disabled={gradeSaving}
                    >
                      {gradeSaving ? "Saving..." : "Save Grade"}
                    </button>
                  </div>
                </form>
              )}

              <div className="fasg-modal-footer">
                <button
                  type="button"
                  className="fasg-btn fasg-btn--secondary"
                  onClick={() => {
                    if (!gradeSaving) {
                      setSelectedAssignment(null);
                      setGradingSubmission(null);
                    }
                  }}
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
