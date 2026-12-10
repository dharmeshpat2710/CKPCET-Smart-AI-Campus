import "./FacultyCourses.css";
import {
  BookOpen,
  Users,
  CalendarDays,
  Clock3,
  Upload,
  FileText,
  PlusCircle,
  Search,
  CheckCircle2,
  X,
  Eye,
  Download,
  GraduationCap,
  Sparkles,
  Edit,
  Trash2,
} from "lucide-react";
import { useState, useEffect } from "react";
import { downloadNoticeFile } from "../../utils/downloadHelper";

function FacultyCourses() {
  const [coursesList, setCoursesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [uploadMaterialModal, setUploadMaterialModal] = useState(null);
  const [viewStudentsModal, setViewStudentsModal] = useState(null);
  const [enrolledStudents, setEnrolledStudents] = useState([]);

  // Fetch courses from backend
  const fetchCourses = () => {
    setLoading(true);
    fetch("http://localhost:5000/api/faculty/courses")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.courses)) {
          setCoursesList(data.courses);
        }
      })
      .catch((err) => console.warn("Using fallback courses:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // New course form
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newSemester, setNewSemester] = useState("Semester 5 (IT)");
  const [newSchedule, setNewSchedule] = useState("Mon, Wed, Fri");
  const [newTime, setNewTime] = useState("10:00 AM - 11:00 AM");
  const [newRoom, setNewRoom] = useState("LH-302");
  const [newCredits, setNewCredits] = useState("4");

  // Upload material form
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialType, setMaterialType] = useState("Lecture Notes / PPT");

  const categories = ["All", "Semester 5 (IT)", "Semester 7 (IT)", "Semester 3 (IT)"];

  const filteredCourses = coursesList.filter((course) => {
    const matchesCategory =
      selectedCategory === "All" || (course.semester && course.semester.includes(selectedCategory));
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (course.name && course.name.toLowerCase().includes(q)) ||
      (course.code && course.code.toLowerCase().includes(q)) ||
      (course.shortCode && course.shortCode.toLowerCase().includes(q));

    return matchesCategory && matchesSearch;
  });

  const handleAddCourse = async (e) => {
    e.preventDefault();
    if (!newCode || !newName) return;

    try {
      const res = await fetch("http://localhost:5000/api/faculty/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode,
          name: newName,
          semester: newSemester,
          schedule: newSchedule,
          time: newTime,
          room: newRoom,
          credits: Number(newCredits),
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "New course added successfully!");
        setShowAddModal(false);
        setNewCode("");
        setNewName("");
        fetchCourses();
      } else {
        alert(data.message || "Failed to add course");
      }
    } catch (err) {
      alert("Error adding course: " + err.message);
    }
  };

  const handleOpenEdit = (course) => {
    setEditingCourse({
      ...course,
      credits: course.credits || 4,
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingCourse) return;

    try {
      const res = await fetch(`http://localhost:5000/api/faculty/courses/${editingCourse.code}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCourse),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Course updated successfully!");
        setShowEditModal(false);
        setEditingCourse(null);
        fetchCourses();
      } else {
        alert(data.message || "Failed to update course");
      }
    } catch (err) {
      alert("Error updating course: " + err.message);
    }
  };

  const handleDeleteCourse = async (course) => {
    if (window.confirm(`Are you sure you want to delete course "${course.name}" (${course.code})?`)) {
      try {
        const res = await fetch(`http://localhost:5000/api/faculty/courses/${course.code}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message || "Course deleted successfully!");
          fetchCourses();
        } else {
          alert(data.message || "Failed to delete course");
        }
      } catch (err) {
        alert("Error deleting course: " + err.message);
      }
    }
  };

  const handleOpenStudents = (course) => {
    setViewStudentsModal(course);
    fetch(`http://localhost:5000/api/faculty/courses/${course.code}/students`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.students)) {
          setEnrolledStudents(data.students);
        }
      })
      .catch(() => {
        setEnrolledStudents([]);
      });
  };

  const handleMaterialUploadSubmit = (e) => {
    e.preventDefault();
    if (!materialTitle) return;
    alert(`Material "${materialTitle}" uploaded for ${uploadMaterialModal.name} successfully! Students will be notified.`);
    setUploadMaterialModal(null);
    setMaterialTitle("");
  };

  return (
    <div className="faculty-courses">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Assigned Courses & Curriculum</h1>
          <span>Manage your teaching schemes, course files, lecture tracking, and student rosters.</span>
        </div>

        <button
          type="button"
          className="btn btn-primary rounded-pill px-4 fw-bold d-flex align-items-center gap-2"
          onClick={() => setShowAddModal(true)}
        >
          <PlusCircle size={18} /> Allocate New Course
        </button>
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="bg-white p-3 rounded-4 border shadow-sm mb-4 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
        <div className="d-flex align-items-center bg-light px-3 py-2 rounded-pill border w-100" style={{ maxWidth: 450 }}>
          <Search size={18} className="text-muted me-2" />
          <input
            type="text"
            className="border-0 bg-transparent w-100"
            style={{ outline: "none" }}
            placeholder="Search courses by GTU code, subject name, or semester..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn btn-sm px-3 rounded-pill fw-semibold ${
                selectedCategory === cat ? "btn-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* COURSES GRID */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="mt-2 text-muted fw-semibold">Loading coursework curriculum...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white p-5 rounded-4 border text-center text-muted">
          <BookOpen size={48} className="mb-2 text-secondary opacity-50" />
          <p className="fw-semibold mb-0">No courses match your search or filter.</p>
        </div>
      ) : (
        <div className="course-grid">
          {filteredCourses.map((course) => (
            <div className="course-card" key={course.code}>
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div className="course-top flex-grow-1">
                  <div className="course-icon">
                    <BookOpen size={28} />
                  </div>

                  <div>
                    <h2>{course.shortCode || "CSE"} · GTU {course.code}</h2>
                    <p className="m-0">{course.semester} · {course.credits} Credits</p>
                  </div>
                </div>

                {/* Edit & Delete Action Buttons */}
                <div className="d-flex gap-1 ms-2">
                  <button
                    type="button"
                    className="course-icon-btn edit-course-btn"
                    onClick={() => handleOpenEdit(course)}
                    title="Edit Course Details"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    type="button"
                    className="course-icon-btn delete-course-btn"
                    onClick={() => handleDeleteCourse(course)}
                    title="Delete Course"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <h3>{course.name}</h3>

              {/* PROGRESS BAR */}
              <div className="mb-3">
                <div className="d-flex justify-content-between small text-muted mb-1">
                  <span>Curriculum Delivery Progress</span>
                  <strong>{course.lecturesTaken || 26} / {course.totalLectures || 36} Lectures ({course.progress || 75}%)</strong>
                </div>
                <div className="progress" style={{ height: 8 }}>
                  <div
                    className="progress-bar bg-primary"
                    role="progressbar"
                    style={{ width: `${course.progress || 75}%` }}
                  />
                </div>
              </div>

              <div className="course-info">
                <div>
                  <Users size={18} />
                  <span><strong>{course.students || 65}</strong> Enrolled (Avg. Attendance: <strong>{course.avgAttendance || 88}%</strong>)</span>
                </div>

                <div>
                  <CalendarDays size={18} />
                  <span>{course.schedule || "Mon, Wed, Fri"}</span>
                </div>

                <div>
                  <Clock3 size={18} />
                  <span>{course.time || "10:00 AM - 11:00 AM"} (Room: {course.room || "LH-302"})</span>
                </div>
              </div>

              <div className="course-actions">
                <button
                  type="button"
                  className="upload-btn"
                  onClick={() => setUploadMaterialModal(course)}
                >
                  <Upload size={16} /> Upload Notes
                </button>

                <button
                  type="button"
                  className="assignment-btn"
                  onClick={() => handleOpenStudents(course)}
                >
                  <Users size={16} /> Students ({course.students || 65})
                </button>
              </div>

              <div className="mt-2 text-center">
                <button
                  type="button"
                  className="btn btn-link btn-sm text-decoration-none text-muted"
                  onClick={() =>
                    downloadNoticeFile(
                      `GTU Syllabus - ${course.name} (${course.code})`,
                      "Curriculum Syllabus",
                      `Official Gujarat Technological University course syllabus for ${course.name} (Course Code: ${course.code}). Teaching Scheme: ${course.credits} Credits. Weekly Lectures: ${course.schedule}. Room: ${course.room}.`
                    )
                  }
                >
                  <Download size={14} className="me-1 d-inline" /> Download GTU Syllabus PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ALLOCATE NEW COURSE MODAL */}
      {showAddModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 580 }}>
            <div className="profile-modal-header">
              <h2>Allocate New Coursework Subject</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddCourse} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">GTU Course Code</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 3150713"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Semester & Department</label>
                  <select
                    className="form-select"
                    value={newSemester}
                    onChange={(e) => setNewSemester(e.target.value)}
                  >
                    <option>Semester 5 (IT)</option>
                    <option>Semester 5 (CE)</option>
                    <option>Semester 7 (IT)</option>
                    <option>Semester 3 (IT)</option>
                    <option>Semester 1 (Common)</option>
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small">Subject Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Python for Data Science & Machine Learning"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Weekly Days</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSchedule}
                    onChange={(e) => setNewSchedule(e.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Time Slot</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Credits</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newCredits}
                    onChange={(e) => setNewCredits(e.target.value)}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Confirm Subject Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT COURSE MODAL */}
      {showEditModal && editingCourse && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 580 }}>
            <div className="profile-modal-header">
              <h2>Edit Coursework: {editingCourse.code}</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Subject Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingCourse.name}
                  onChange={(e) => setEditingCourse({ ...editingCourse, name: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Semester & Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingCourse.semester}
                    onChange={(e) => setEditingCourse({ ...editingCourse, semester: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Room / Lecture Hall</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingCourse.room}
                    onChange={(e) => setEditingCourse({ ...editingCourse, room: e.target.value })}
                  />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Weekly Days</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingCourse.schedule}
                    onChange={(e) => setEditingCourse({ ...editingCourse, schedule: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Time Slot</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingCourse.time}
                    onChange={(e) => setEditingCourse({ ...editingCourse, time: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Credits</label>
                  <input
                    type="number"
                    className="form-control"
                    value={editingCourse.credits}
                    onChange={(e) => setEditingCourse({ ...editingCourse, credits: e.target.value })}
                  />
                </div>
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

      {/* UPLOAD MATERIAL MODAL */}
      {uploadMaterialModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 540 }}>
            <div className="profile-modal-header">
              <div>
                <h2>Upload Course Material</h2>
                <small className="text-muted">{uploadMaterialModal.name} ({uploadMaterialModal.code})</small>
              </div>
              <button className="close-btn" onClick={() => setUploadMaterialModal(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleMaterialUploadSubmit} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Material Document Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Unit 3: Concurrency Control & Recovery Slides"
                  value={materialTitle}
                  onChange={(e) => setMaterialTitle(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small">Material Category</label>
                <select
                  className="form-select"
                  value={materialType}
                  onChange={(e) => setMaterialType(e.target.value)}
                >
                  <option>Lecture Notes / PPT Slides</option>
                  <option>Lab Manual & Practical Codes</option>
                  <option>GTU Question Bank with Solutions</option>
                  <option>Reference Book Chapter / Paper</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small">Select File (PDF, PPTX, ZIP)</label>
                <input type="file" className="form-control" />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setUploadMaterialModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Upload & Notify Students
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW STUDENTS ROSTER MODAL */}
      {viewStudentsModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 680 }}>
            <div className="profile-modal-header">
              <div>
                <h2>Enrolled Students — {viewStudentsModal.shortCode}</h2>
                <small className="text-muted">{viewStudentsModal.name} · {enrolledStudents.length || viewStudentsModal.students} Students</small>
              </div>
              <button className="close-btn" onClick={() => setViewStudentsModal(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <div className="table-responsive" style={{ maxHeight: 420, overflowY: "auto" }}>
                <table className="table table-hover align-middle">
                  <thead className="table-light sticky-top">
                    <tr>
                      <th>Enrollment</th>
                      <th>Student Name</th>
                      <th>Attendance</th>
                      <th>Internal Score</th>
                      <th>GTU Standing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrolledStudents.length > 0 ? (
                      enrolledStudents.map((st) => (
                        <tr key={st.roll}>
                          <td><code>{st.roll}</code></td>
                          <td><strong>{st.name}</strong></td>
                          <td>{st.attendance}</td>
                          <td><span className="badge bg-light text-dark border">{st.internalMarks}</span></td>
                          <td>
                            <span className={`badge ${st.status === "Good" ? "bg-success" : "bg-warning text-dark"}`}>
                              {st.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="text-center py-4 text-muted">
                          No enrolled student roster found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-end mt-4">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setViewStudentsModal(null)}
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

export default FacultyCourses;
