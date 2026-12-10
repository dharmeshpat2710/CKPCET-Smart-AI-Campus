import { useState, useEffect } from "react";
import "./AdminCourses.css";
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  GraduationCap,
  Layers,
} from "lucide-react";

import { initialCoursesDataset } from "../../data/campusDataset";

function AdminCourses() {
  const [coursesList, setCoursesList] = useState(initialCoursesDataset);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);

  const fetchCourses = () => {
    fetch("http://localhost:5000/api/admin/courses")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.courses)) {
          const normalized = data.courses.map((c) => ({
            code: c.code,
            name: c.name,
            department: c.department_name || c.department || "Information Technology",
            semester: c.semester || 5,
            credits: c.credits || 4,
            faculty: c.faculty_name || c.faculty || "Prof. Suhani Chauhan",
          }));
          setCoursesList(normalized);
        }
      })
      .catch((err) => console.warn("Using fallback courses:", err));
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    department: "Information Technology",
    semester: 5,
    credits: 4,
    faculty: "",
  });

  const filteredCourses = coursesList.filter((c) => {
    const matchesDept = deptFilter === "All" || c.department === deptFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.faculty.toLowerCase().includes(q);

    return matchesDept && matchesSearch;
  });

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      alert("Please provide Course Code and Course Title.");
      return;
    }

    try {
      if (editingCourse) {
        const res = await fetch(`http://localhost:5000/api/admin/courses/${encodeURIComponent(editingCourse.code)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Course details updated successfully in database!");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/admin/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("New course syllabus and credits added to database!");
        }
      }
    } catch (err) {
      console.error("Error saving course:", err);
      if (editingCourse) {
        setCoursesList(coursesList.map((c) => (c.code === editingCourse.code ? { ...c, ...formData } : c)));
      } else {
        setCoursesList([...coursesList, formData]);
      }
    }

    fetchCourses();
    setShowModal(false);
    setEditingCourse(null);
  };

  const handleEdit = (item) => {
    setEditingCourse(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (code, name) => {
    if (window.confirm(`Are you sure you want to delete course "${name}" (${code})?`)) {
      try {
        await fetch(`http://localhost:5000/api/admin/courses/${encodeURIComponent(code)}`, {
          method: "DELETE",
        });
        fetchCourses();
      } catch (err) {
        console.error("Error deleting course:", err);
        setCoursesList(coursesList.filter((c) => c.code !== code));
      }
    }
  };

  return (
    <div className="courses-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>GTU Curriculum & Course Management</h1>
          <span>Manage university syllabus codes, credit assignments, and faculty allotments across semesters.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingCourse(null);
            setFormData({
              code: "3150" + Math.floor(700 + Math.random() * 90),
              name: "",
              department: "Information Technology",
              semester: 5,
              credits: 4,
              faculty: "Prof. Rajesh Kumar",
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Add Course
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <BookOpen size={30} />
          <h2>{coursesList.length}</h2>
          <span>Active Courses</span>
        </div>

        <div className="stat-card green">
          <h2>7</h2>
          <span>Engineering Depts</span>
        </div>

        <div className="stat-card orange">
          <h2>
            {coursesList.reduce((acc, curr) => acc + Number(curr.credits), 0)}
          </h2>
          <span>Total Credit Points</span>
        </div>

        <div className="stat-card purple">
          <h2>GTU</h2>
          <span>Affiliation Standard</span>
        </div>
      </div>

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search course by name, GTU code, or faculty..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="small text-muted">Filter Dept:</span>
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="All">All Departments</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Computer Engineering">Computer Engineering</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>GTU Code</th>
              <th>Course Title</th>
              <th>Department</th>
              <th>Semester</th>
              <th>Credits</th>
              <th>Assigned Faculty</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredCourses.map((course) => (
              <tr key={course.code}>
                <td><code>{course.code}</code></td>
                <td><strong>{course.name}</strong></td>
                <td>{course.department}</td>
                <td>Semester {course.semester}</td>
                <td><span className="badge bg-light text-dark border">{course.credits} Credits</span></td>
                <td>{course.faculty}</td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(course)}
                      title="Edit Course"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(course.code, course.name)}
                      title="Delete Course"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT COURSE MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 540 }}>
            <div className="profile-modal-header">
              <h2>{editingCourse ? "Edit Course Syllabus" : "Add Course"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingCourse(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <label className="form-label fw-bold">Course Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Advanced Database Management System"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">GTU Code</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 3150710"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Department</label>
                  <select
                    className="form-select"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option>Information Technology</option>
                    <option>Computer Engineering</option>
                    <option>Artificial Intelligence & Data Science</option>
                    <option>Mechanical Engineering</option>
                  </select>
                </div>

                <div className="col-md-3">
                  <label className="form-label fw-bold">Semester</label>
                  <select
                    className="form-select"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })}
                  >
                    <option>1</option>
                    <option>2</option>
                    <option>3</option>
                    <option>4</option>
                    <option>5</option>
                    <option>6</option>
                    <option>7</option>
                    <option>8</option>
                  </select>
                </div>

                <div className="col-md-3">
                  <label className="form-label fw-bold">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    className="form-control"
                    value={formData.credits}
                    onChange={(e) => setFormData({ ...formData, credits: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold">Assigned Faculty In-Charge</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Prof. Rajesh Kumar"
                  value={formData.faculty}
                  onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                  required
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCourse(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingCourse ? "Save Changes" : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCourses;
