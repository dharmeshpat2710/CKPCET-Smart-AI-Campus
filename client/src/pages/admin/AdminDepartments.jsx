import { useState, useEffect } from "react";
import "./AdminDepartments.css";
import {
  Building2,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Users,
  FlaskConical,
} from "lucide-react";

const initialDepartments = [
  {
    id: "IT01",
    name: "Information Technology",
    hod: "Prof. Rajesh Kumar",
    faculty: 14,
    students: 420,
    intake: 120,
    labs: 8,
  },
  {
    id: "CE02",
    name: "Computer Engineering",
    hod: "Dr. Mehul Shah",
    faculty: 16,
    students: 510,
    intake: 150,
    labs: 10,
  },
  {
    id: "AI03",
    name: "Artificial Intelligence & Data Science",
    hod: "Dr. Priya Patel",
    faculty: 10,
    students: 240,
    intake: 60,
    labs: 6,
  },
  {
    id: "ME04",
    name: "Mechanical Engineering",
    hod: "Dr. Amit Desai",
    faculty: 12,
    students: 320,
    intake: 90,
    labs: 9,
  },
  {
    id: "CL05",
    name: "Civil Engineering",
    hod: "Dr. Neha Joshi",
    faculty: 10,
    students: 280,
    intake: 60,
    labs: 7,
  },
  {
    id: "EE06",
    name: "Electrical Engineering",
    hod: "Dr. Sanjay Bhatt",
    faculty: 9,
    students: 260,
    intake: 60,
    labs: 6,
  },
];

function AdminDepartments() {
  const [deptList, setDeptList] = useState(initialDepartments);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);

  const fetchDepartments = () => {
    fetch("http://localhost:5000/api/admin/departments")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.departments) && data.departments.length > 0) {
          setDeptList(data.departments);
        }
      })
      .catch((err) => console.warn("Using fallback departments:", err));
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    hod: "",
    faculty: 10,
    students: 120,
    intake: 60,
    labs: 5,
  });

  const filteredDepts = deptList.filter((d) => {
    const q = search.toLowerCase();
    return (
      d.name.toLowerCase().includes(q) ||
      d.id.toLowerCase().includes(q) ||
      d.hod.toLowerCase().includes(q)
    );
  });

  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.id.trim()) {
      alert("Please enter department name and department code.");
      return;
    }

    try {
      if (editingDept) {
        const res = await fetch(`http://localhost:5000/api/admin/departments/${encodeURIComponent(editingDept.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Department details updated successfully in database!");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/admin/departments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("New engineering department added to database!");
        }
      }
    } catch (err) {
      console.error("Error saving department:", err);
      if (editingDept) {
        setDeptList(deptList.map((d) => (d.id === editingDept.id ? { ...d, ...formData } : d)));
      } else {
        setDeptList([...deptList, formData]);
      }
    }

    fetchDepartments();
    setShowModal(false);
    setEditingDept(null);
  };

  const handleEdit = (item) => {
    setEditingDept(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to remove the ${name} department?`)) {
      try {
        await fetch(`http://localhost:5000/api/admin/departments/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        fetchDepartments();
      } catch (err) {
        console.error("Error deleting department:", err);
        setDeptList(deptList.filter((d) => d.id !== id));
      }
    }
  };

  const totalStudents = deptList.reduce((acc, curr) => acc + Number(curr.students), 0);
  const totalFaculty = deptList.reduce((acc, curr) => acc + Number(curr.faculty), 0);

  return (
    <div className="departments-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Academic Departments</h1>
          <span>Manage engineering divisions, HOD appointments, annual student intake, and laboratory infrastructure.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingDept(null);
            setFormData({
              id: "DEPT0" + (deptList.length + 1),
              name: "",
              hod: "",
              faculty: 12,
              students: 120,
              intake: 60,
              labs: 6,
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Add Department
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <Building2 size={32} />
          <h2>{deptList.length}</h2>
          <span>Engineering Departments</span>
        </div>

        <div className="stat-card">
          <h2>{totalFaculty}</h2>
          <span>Professors & Faculty</span>
        </div>

        <div className="stat-card">
          <h2>{totalStudents}</h2>
          <span>Enrolled Students</span>
        </div>
      </div>

      <div className="search-box">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search department by name, code, or HOD..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Dept Code</th>
              <th>Department Name</th>
              <th>Head of Department (HOD)</th>
              <th>Annual Intake</th>
              <th>Faculty</th>
              <th>Labs</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredDepts.map((dept) => (
              <tr key={dept.id}>
                <td><code>{dept.id}</code></td>
                <td><strong>{dept.name}</strong></td>
                <td>{dept.hod}</td>
                <td><span className="badge bg-light text-dark border">{dept.intake} Seats</span></td>
                <td><span className="badge bg-primary-subtle text-primary">{dept.faculty} Faculty</span></td>
                <td>
                  <small className="text-muted">
                    <FlaskConical size={13} className="me-1 d-inline" />
                    {dept.labs} Labs
                  </small>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(dept)}
                      title="Edit Department"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(dept.id, dept.name)}
                      title="Delete Department"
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

      {/* ADD / EDIT DEPARTMENT MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 540 }}>
            <div className="profile-modal-header">
              <h2>{editingDept ? "Edit Department" : "Add Engineering Department"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingDept(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDept} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <label className="form-label fw-bold">Department Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Information Technology"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Dept Code</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. IT01"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold">Head of Department (HOD)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Prof. Rajesh Kumar"
                  value={formData.hod}
                  onChange={(e) => setFormData({ ...formData, hod: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label className="form-label fw-bold">Annual Intake</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.intake}
                    onChange={(e) => setFormData({ ...formData, intake: Number(e.target.value) })}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Faculty Count</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.faculty}
                    onChange={(e) => setFormData({ ...formData, faculty: Number(e.target.value) })}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Labs Count</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.labs}
                    onChange={(e) => setFormData({ ...formData, labs: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingDept(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingDept ? "Save Changes" : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDepartments;
