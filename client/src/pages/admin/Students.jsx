import { useState, useEffect } from "react";
import "./Students.css";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  X,
  CheckCircle2,
  Filter,
  Download,
  GraduationCap,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";
import { initialStudentsDataset } from "../../data/campusDataset";

function Students() {
  const [students, setStudents] = useState(initialStudentsDataset);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const fetchStudents = () => {
    fetch("http://localhost:5000/api/admin/students")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.students)) {
          const normalized = data.students.map((s, idx) => ({
            id: s.id || idx + 1,
            enrollment: s.enrollment,
            name: s.name,
            email: s.email || `${s.enrollment}@ckpcet.ac.in`,
            department: s.department_name || s.department || "Information Technology",
            semester: String(s.semester || 5),
            division: s.division || "A",
            status: s.status || "Active",
            cpi: String(s.cpi || "8.00"),
            attendance: String(s.cumulative_attendance ? `${s.cumulative_attendance}%` : (s.attendance || "85%")),
            mobile: s.mobile || "+91 98251 08121",
          }));
          setStudents(normalized);
        }
      })
      .catch((err) => console.warn("Using fallback students:", err));
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    enrollment: "",
    email: "",
    mobile: "+91 98251 08121",
    department: "Information Technology",
    semester: "5",
    division: "A",
    status: "Active",
    cpi: "8.00",
    attendance: "85",
  });

  const filteredStudents = students.filter((s) => {
    const matchesDept = deptFilter === "All" || s.department === deptFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(q) ||
      s.enrollment.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q);

    return matchesDept && matchesSearch;
  });

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.enrollment.trim()) {
      alert("Please fill all required student details.");
      return;
    }

    const payload = {
      ...formData,
      email: formData.email.trim(),
      college_email: formData.email.trim(),
      cpi: parseFloat(formData.cpi) || 8.0,
      attendance: parseFloat(String(formData.attendance).replace("%", "")) || 85,
    };

    if (editingStudent) {
      try {
        const res = await fetch(`http://localhost:5000/api/admin/students/${encodeURIComponent(editingStudent.enrollment)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          alert("Student record updated successfully in PostgreSQL database!");
        }
      } catch (err) {
        console.warn("Backend update error:", err);
      }
      setEditingStudent(null);
    } else {
      try {
        const res = await fetch("http://localhost:5000/api/admin/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          alert("New student registered successfully under GTU Code 009 and saved to PostgreSQL!");
        }
      } catch (err) {
        console.warn("Backend insert error:", err);
      }
    }

    fetchStudents();
    setShowAddModal(false);
    setFormData({
      name: "",
      enrollment: "",
      email: "",
      mobile: "+91 98251 08121",
      department: "Information Technology",
      semester: "5",
      division: "A",
      status: "Active",
      cpi: "8.00",
      attendance: "85",
    });
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      enrollment: student.enrollment,
      email: student.email || `${student.enrollment}@ckpcet.ac.in`,
      mobile: student.mobile || "+91 98251 08121",
      department: student.department || "Information Technology",
      semester: String(student.semester || 5),
      division: student.division || "A",
      status: student.status || "Active",
      cpi: String(student.cpi || "8.00"),
      attendance: student.attendance ? String(student.attendance).replace("%", "") : "85",
    });
    setShowAddModal(true);
  };

  const handleDelete = async (enrollment, name) => {
    if (window.confirm(`Are you sure you want to permanently delete student "${name}" (${enrollment})?`)) {
      try {
        const res = await fetch(`http://localhost:5000/api/admin/students/${encodeURIComponent(enrollment)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(`Student "${name}" (${enrollment}) deleted successfully from database.`);
        } else {
          alert(`Could not delete student: ${data.message}`);
        }
      } catch (err) {
        console.warn("Backend delete error:", err);
      }
      fetchStudents();
    }
  };

  const handleExportRoster = () => {
    const html = `<!DOCTYPE html><html><head><title>CKPCET Student Enrollment Roster</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:8px;text-align:left;}th{background:#0f3460;color:#fff;}h2,h3{color:#0f3460;margin:4px 0;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Student Enrollment Directory (GTU Code: 009)</h3><p><strong>Filter:</strong> ${deptFilter} | <strong>Total Students:</strong> ${filteredStudents.length}</p><table><thead><tr><th>Enrollment No</th><th>Student Name</th><th>Department</th><th>Semester & Div</th><th>CPI</th><th>Attendance</th><th>Status</th></tr></thead><tbody>${filteredStudents.map(s => `<tr><td>${s.enrollment}</td><td>${s.name}</td><td>${s.department}</td><td>Sem ${s.semester} (${s.division})</td><td>${s.cpi || "—"}</td><td>${s.attendance || "—"}</td><td>${s.status}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob(`CKPCET_Student_Directory_${new Date().toISOString().slice(0, 10)}.html`, html);
  };

  return (
    <div className="students-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Student Directory & Enrollment</h1>
          <span>Manage university admissions, enrollment records, department affiliations, and GTU eligibility.</span>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-success rounded-pill px-3 fw-bold"
            onClick={handleExportRoster}
          >
            <Download size={16} className="me-1 d-inline" /> Export Roster PDF
          </button>

          <button
            type="button"
            className="add-btn border-0"
            onClick={() => {
              setEditingStudent(null);
              setFormData({
                name: "",
                enrollment: "",
                email: "",
                department: "Information Technology",
                semester: "5",
                division: "A",
                status: "Active",
                cpi: "8.00",
                attendance: "85%",
              });
              setShowAddModal(true);
            }}
          >
            <Plus size={18} /> Add New Student
          </button>
        </div>
      </div>

      {/* STATS TILES */}
      <div className="row g-3 mb-4">
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-navy">{students.length}</h3>
            <small className="text-muted fw-semibold">Total Students</small>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-success">{students.filter((s) => s.status === "Active").length}</h3>
            <small className="text-muted fw-semibold">Active Enrollment</small>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-primary">{students.filter((s) => s.department === "Information Technology").length}</h3>
            <small className="text-muted fw-semibold">IT Department</small>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-warning">{students.filter((s) => s.status === "Inactive").length}</h3>
            <small className="text-muted fw-semibold">On Leave / Inactive</small>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search student by name, enrollment, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="small text-muted">Filter:</span>
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="All">All Departments</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Computer Engineering">Computer Engineering</option>
            <option value="Mechanical Engineering">Mechanical Engineering</option>
            <option value="Artificial Intelligence & Data Science">AI & Data Science</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Enrollment No.</th>
              <th>Student Name</th>
              <th>Department</th>
              <th>Semester & Div</th>
              <th>CPI & Attendance</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id}>
                <td><code>{student.enrollment}</code></td>
                <td>
                  <strong>{student.name}</strong>
                  <div className="text-muted small">{student.email}</div>
                </td>
                <td>{student.department}</td>
                <td>Semester {student.semester} ({student.division})</td>
                <td>
                  <span className="badge bg-light text-dark border me-1">CPI: {student.cpi || "8.0"}</span>
                  <span className={`badge ${parseInt(student.attendance) >= 75 ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                    {student.attendance}
                  </span>
                </td>
                <td>
                  <span
                    className={
                      student.status === "Active"
                        ? "status active"
                        : "status inactive"
                    }
                  >
                    {student.status}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(student)}
                      title="Edit student"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(student.enrollment, student.name)}
                      title="Delete student"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-4 text-muted">
                  No students found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT STUDENT MODAL */}
      {showAddModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 580 }}>
            <div className="profile-modal-header">
              <h2>{editingStudent ? "Edit Student Details" : "Register New Student"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingStudent(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Student Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dharmesh Patel"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">
                    Enrollment Number {editingStudent && <span className="text-muted small fw-normal">(Unique ID)</span>}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 240090116038"
                    value={formData.enrollment}
                    onChange={(e) => setFormData({ ...formData, enrollment: e.target.value })}
                    disabled={Boolean(editingStudent)}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-7">
                  <label className="form-label fw-bold">College Email</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="student@ckpcet.ac.in"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label fw-bold">Mobile Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="+91 98251 08121"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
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
                    <option>Civil Engineering</option>
                    <option>Electrical Engineering</option>
                  </select>
                </div>

                <div className="col-md-3">
                  <label className="form-label fw-bold">Semester</label>
                  <select
                    className="form-select"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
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
                  <label className="form-label fw-bold">Division</label>
                  <select
                    className="form-select"
                    value={formData.division}
                    onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                  >
                    <option>A</option>
                    <option>B</option>
                    <option>C</option>
                  </select>
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label fw-bold">GTU CPI (0 - 10)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    className="form-control"
                    placeholder="8.50"
                    value={formData.cpi}
                    onChange={(e) => setFormData({ ...formData, cpi: e.target.value })}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Attendance (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="form-control"
                    placeholder="85"
                    value={formData.attendance}
                    onChange={(e) => setFormData({ ...formData, attendance: e.target.value })}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingStudent(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingStudent ? "Save Changes" : "Register Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Students;
