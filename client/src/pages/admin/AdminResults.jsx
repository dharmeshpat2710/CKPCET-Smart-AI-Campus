import { useState, useEffect } from "react";
import "./AdminResults.css";
import {
  GraduationCap,
  Search,
  Plus,
  Pencil,
  Eye,
  Trash2,
  X,
  Award,
  Download,
} from "lucide-react";

const initialResults = [
  {
    enrollment: "240090116038",
    name: "Dharmesh Patel",
    department: "Information Technology",
    semester: 5,
    spi: "8.74",
    cpi: "8.21",
    status: "Distinction",
  },
];

function AdminResults() {
  const [resultsList, setResultsList] = useState(initialResults);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingResult, setEditingResult] = useState(null);

  const fetchResults = () => {
    fetch("http://localhost:5000/api/admin/results")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.results)) {
          setResultsList(data.results);
        }
      })
      .catch((err) => console.warn("Using fallback results:", err));
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const [formData, setFormData] = useState({
    enrollment: "",
    name: "",
    department: "Information Technology",
    semester: 5,
    spi: "8.50",
    cpi: "8.20",
    status: "Pass",
  });

  const filteredResults = resultsList.filter((r) => {
    const matchesDept = deptFilter === "All" || r.department === deptFilter;
    const matchesStatus = statusFilter === "All" || r.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      r.name.toLowerCase().includes(q) ||
      r.enrollment.toLowerCase().includes(q) ||
      r.department.toLowerCase().includes(q);

    return matchesDept && matchesStatus && matchesSearch;
  });

  const handleSaveResult = async (e) => {
    e.preventDefault();
    if (!formData.enrollment.trim() || !formData.name.trim()) {
      alert("Please provide enrollment number and student name.");
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/admin/results/${encodeURIComponent(formData.enrollment)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        alert("Student grade card saved successfully in database!");
      }
    } catch (err) {
      console.error("Error saving result:", err);
      if (editingResult) {
        setResultsList(resultsList.map((r) => (r.enrollment === editingResult.enrollment ? { ...r, ...formData } : r)));
      } else {
        setResultsList([formData, ...resultsList]);
      }
    }

    fetchResults();
    setShowModal(false);
    setEditingResult(null);
  };

  const handleEdit = (item) => {
    setEditingResult(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (enrollment, name) => {
    if (window.confirm(`Are you sure you want to delete result for "${name}" (${enrollment})?`)) {
      try {
        const res = await fetch(`http://localhost:5000/api/admin/results/${encodeURIComponent(enrollment)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(`Exam result for "${name}" (${enrollment}) deleted successfully.`);
        } else {
          alert(`Could not delete result: ${data.message}`);
        }
      } catch (err) {
        console.error("Error deleting result:", err);
      }
      fetchResults();
    }
  };

  return (
    <div className="results-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>University Examination Results & Marksheets</h1>
          <span>Manage GTU semester results, SPI/CPI distribution, rankings, and marksheet publishing.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingResult(null);
            setFormData({
              enrollment: "",
              name: "",
              department: "Information Technology",
              semester: 5,
              spi: "8.50",
              cpi: "8.20",
              status: "Pass",
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Publish Result
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <GraduationCap size={30} />
          <h2>2,458</h2>
          <span>Total Results</span>
        </div>

        <div className="stat-card green">
          <h2>91.8%</h2>
          <span>GTU Pass Percentage</span>
        </div>

        <div className="stat-card orange">
          <h2>612</h2>
          <span>Distinction Rankers</span>
        </div>

        <div className="stat-card purple">
          <h2>0</h2>
          <span>Pending Gazettes</span>
        </div>
      </div>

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
          </select>

          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Grades</option>
            <option value="Distinction">Distinction (CPI ≥ 8.5)</option>
            <option value="Pass">Pass</option>
            <option value="ATKT">ATKT / Remedial</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Enrollment</th>
              <th>Student Name</th>
              <th>Department</th>
              <th>Semester</th>
              <th>SPI</th>
              <th>CPI</th>
              <th>Result Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredResults.map((student) => (
              <tr key={student.enrollment}>
                <td><code>{student.enrollment}</code></td>
                <td><strong>{student.name}</strong></td>
                <td>{student.department}</td>
                <td>Semester {student.semester}</td>
                <td><strong className="text-primary">{student.spi}</strong></td>
                <td><strong>{student.cpi}</strong></td>
                <td>
                  <span className={`status ${student.status.toLowerCase()}`}>
                    {student.status}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(student)}
                      title="Edit Result"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(student.enrollment, student.name)}
                      title="Delete Result"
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

      {/* PUBLISH / EDIT RESULT MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>{editingResult ? "Update GTU Grade Record" : "Publish GTU Semester Result"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingResult(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveResult} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Student Name</label>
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
                  <label className="form-label fw-bold">Enrollment Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 240090116038"
                    value={formData.enrollment}
                    onChange={(e) => setFormData({ ...formData, enrollment: e.target.value })}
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
                    <option>Mechanical Engineering</option>
                  </select>
                </div>

                <div className="col-md-6">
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
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label className="form-label fw-bold">SPI</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 8.74"
                    value={formData.spi}
                    onChange={(e) => setFormData({ ...formData, spi: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">CPI</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 8.21"
                    value={formData.cpi}
                    onChange={(e) => setFormData({ ...formData, cpi: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Result Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option>Distinction</option>
                    <option>Pass</option>
                    <option>ATKT</option>
                  </select>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingResult(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingResult ? "Save Changes" : "Publish Grade Card"}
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
