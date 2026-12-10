import { useState, useEffect } from "react";
import "./Faculty.css";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  BookOpen,
  Download,
  GraduationCap,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";
import { initialFacultyDataset } from "../../data/campusDataset";

function Faculty() {
  const [facultyList, setFacultyList] = useState(initialFacultyDataset);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);

  const fetchFaculty = () => {
    fetch("http://localhost:5000/api/admin/faculty")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.faculty)) {
          const normalized = data.faculty.map((f, idx) => ({
            id: f.faculty_id || f.id || `FAC_${idx + 1}`,
            name: f.name,
            department: f.department_name || f.department || "Information Technology",
            designation: f.designation || "Assistant Professor",
            email: f.email || `${f.name.toLowerCase().replace(/\s+/g, ".")}@ckpcet.ac.in`,
            phone: f.mobile || f.phone || "+91 98251 08121",
            subjects: f.specialization || f.subjects || "Core Engineering",
            status: f.status || "Active",
          }));
          setFacultyList(normalized);
        }
      })
      .catch((err) => console.warn("Using fallback faculty:", err));
  };

  useEffect(() => {
    fetchFaculty();
  }, []);

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    department: "Information Technology",
    designation: "Assistant Professor",
    email: "",
    phone: "",
    subjects: "",
    status: "Active",
  });

  const filteredFaculty = facultyList.filter((f) => {
    const matchesDept = deptFilter === "All" || f.department === deptFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      f.name.toLowerCase().includes(q) ||
      f.id.toLowerCase().includes(q) ||
      f.department.toLowerCase().includes(q) ||
      (f.subjects && f.subjects.toLowerCase().includes(q));

    return matchesDept && matchesSearch;
  });

  const handleSaveFaculty = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.id.trim()) {
      alert("Please provide faculty name and faculty ID.");
      return;
    }

    try {
      if (editingFaculty) {
        const res = await fetch(`http://localhost:5000/api/admin/faculty/${encodeURIComponent(editingFaculty.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Faculty record updated successfully in database!");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/admin/faculty", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("New faculty member appointed and saved in database!");
        }
      }
    } catch (err) {
      console.error("Error saving faculty:", err);
      if (editingFaculty) {
        setFacultyList(facultyList.map((f) => (f.id === editingFaculty.id ? { ...f, ...formData } : f)));
      } else {
        setFacultyList([formData, ...facultyList]);
      }
    }

    fetchFaculty();
    setShowModal(false);
    setEditingFaculty(null);
  };

  const handleEdit = (item) => {
    setEditingFaculty(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to remove faculty "${name}"?`)) {
      try {
        await fetch(`http://localhost:5000/api/admin/faculty/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        fetchFaculty();
      } catch (err) {
        console.error("Error deleting faculty:", err);
        setFacultyList(facultyList.filter((f) => f.id !== id));
      }
    }
  };

  const handleExportFacultyPDF = () => {
    const html = `<!DOCTYPE html><html><head><title>CKPCET Faculty Directory</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:8px;text-align:left;}th{background:#0f3460;color:#fff;}h2,h3{color:#0f3460;margin:4px 0;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Academic Staff & Faculty Directory (GTU Code: 009)</h3><p><strong>Filter:</strong> ${deptFilter} | <strong>Total Faculty:</strong> ${filteredFaculty.length}</p><table><thead><tr><th>Faculty ID</th><th>Faculty Name & Designation</th><th>Department</th><th>Subjects Handled</th><th>Email</th><th>Phone</th><th>Status</th></tr></thead><tbody>${filteredFaculty.map(f => `<tr><td>${f.id}</td><td>${f.name} (${f.designation})</td><td>${f.department}</td><td>${f.subjects || "—"}</td><td>${f.email}</td><td>${f.phone}</td><td>${f.status}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob(`CKPCET_Faculty_Directory_${new Date().toISOString().slice(0, 10)}.html`, html);
  };

  return (
    <div className="faculty-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Faculty Management Directory</h1>
          <span>Manage academic staff appointments, professorships, teaching allotments, and contact records.</span>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-success rounded-pill px-3 fw-bold"
            onClick={handleExportFacultyPDF}
          >
            <Download size={16} className="me-1 d-inline" /> Export Directory PDF
          </button>

          <button
            type="button"
            className="add-btn border-0"
            onClick={() => {
              setEditingFaculty(null);
              setFormData({
                id: "FAC" + Math.floor(1000 + Math.random() * 9000),
                name: "",
                department: "Information Technology",
                designation: "Assistant Professor",
                email: "",
                phone: "",
                subjects: "",
                status: "Active",
              });
              setShowModal(true);
            }}
          >
            <Plus size={18} /> Add Faculty Member
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <h2>{facultyList.length}</h2>
          <span>Total Faculty</span>
        </div>
        <div className="stat-card green">
          <h2>{facultyList.filter((f) => f.status === "Active").length}</h2>
          <span>Active Staff</span>
        </div>
        <div className="stat-card orange">
          <h2>{facultyList.filter((f) => f.status !== "Active").length}</h2>
          <span>On Leave / Deputation</span>
        </div>
        <div className="stat-card purple">
          <h2>7</h2>
          <span>Engineering Depts</span>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search faculty by name, ID, department, or subject..."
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
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Faculty ID</th>
              <th>Faculty Name & Designation</th>
              <th>Department</th>
              <th>Subjects Handled</th>
              <th>Contact Info</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredFaculty.map((item) => (
              <tr key={item.id}>
                <td><code>{item.id}</code></td>
                <td>
                  <strong>{item.name}</strong>
                  <div className="text-primary small fw-semibold">{item.designation}</div>
                </td>
                <td>{item.department}</td>
                <td>
                  <span className="badge bg-light text-dark border">
                    <BookOpen size={12} className="me-1 d-inline" />
                    {item.subjects || "General Engineering"}
                  </span>
                </td>
                <td>
                  <div className="small text-muted">
                    <div><Mail size={12} className="me-1 d-inline" />{item.email}</div>
                    <div><Phone size={12} className="me-1 d-inline" />{item.phone}</div>
                  </div>
                </td>
                <td>
                  <span
                    className={
                      item.status === "Active"
                        ? "status active"
                        : "status inactive"
                    }
                  >
                    {item.status}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(item)}
                      title="Edit Faculty"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(item.id, item.name)}
                      title="Delete Faculty"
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

      {/* ADD / EDIT FACULTY MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 580 }}>
            <div className="profile-modal-header">
              <h2>{editingFaculty ? "Edit Faculty Record" : "Appoint New Faculty"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingFaculty(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFaculty} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Faculty Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dr. Rajesh Kumar"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Faculty ID</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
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
                    <option>Civil Engineering</option>
                    <option>Electrical Engineering</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Designation</label>
                  <select
                    className="form-select"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  >
                    <option>Professor</option>
                    <option>Head of Department & Professor</option>
                    <option>Associate Professor</option>
                    <option>Assistant Professor</option>
                    <option>Visiting Faculty</option>
                  </select>
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Official Email</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="faculty@ckpcet.ac.in"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold">Subjects Handled</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Advanced DBMS, Data Science"
                  value={formData.subjects}
                  onChange={(e) => setFormData({ ...formData, subjects: e.target.value })}
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold">Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option>Active</option>
                  <option>On Leave</option>
                  <option>Relieved</option>
                </select>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingFaculty(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingFaculty ? "Save Changes" : "Confirm Appointment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Faculty;
