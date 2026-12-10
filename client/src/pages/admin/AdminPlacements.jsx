import { useState, useEffect } from "react";
import "./AdminPlacements.css";
import {
  BriefcaseBusiness,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Award,
  Users,
} from "lucide-react";

const initialPlacements = [
  {
    id: 1,
    company: "Tata Consultancy Services (TCS)",
    role: "System Engineer / Digital Specialist",
    package: "7.2 LPA",
    eligible: "IT, CE (Min 6.5 CPI)",
    date: "22 Jul 2026",
    status: "Open",
    registered: 112,
  },
  {
    id: 2,
    company: "Infosys",
    role: "Specialist Programmer",
    package: "6.0 LPA",
    eligible: "All Engineering Branches",
    date: "25 Jul 2026",
    status: "Open",
    registered: 145,
  },
  {
    id: 3,
    company: "Accenture",
    role: "Associate Software Engineer",
    package: "6.5 LPA",
    eligible: "IT, CE, AI",
    date: "28 Jul 2026",
    status: "Closed",
    registered: 98,
  },
  {
    id: 4,
    company: "Capgemini",
    role: "Senior Analyst",
    package: "5.5 LPA",
    eligible: "IT, CE, EC",
    date: "30 Jul 2026",
    status: "Upcoming",
    registered: 64,
  },
  {
    id: 5,
    company: "L&T Infotech",
    role: "Graduate Engineer Trainee",
    package: "6.2 LPA",
    eligible: "IT, CE, Mechanical, Civil",
    date: "05 Aug 2026",
    status: "Upcoming",
    registered: 80,
  },
];

function AdminPlacements() {
  const [drivesList, setDrivesList] = useState(initialPlacements);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);

  const fetchPlacements = () => {
    fetch("http://localhost:5000/api/admin/placements")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.placements) && data.placements.length > 0) {
          setDrivesList(data.placements);
        }
      })
      .catch((err) => console.warn("Using fallback placements:", err));
  };

  useEffect(() => {
    fetchPlacements();
  }, []);

  const [formData, setFormData] = useState({
    company: "",
    role: "",
    package: "",
    eligible: "IT, CE",
    date: "",
    status: "Open",
    registered: 0,
  });

  const filteredDrives = drivesList.filter((d) => {
    const matchesStatus =
      statusFilter === "All" || d.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      d.company.toLowerCase().includes(q) ||
      d.role.toLowerCase().includes(q) ||
      d.eligible.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  const handleSaveDrive = async (e) => {
    e.preventDefault();
    if (!formData.company.trim() || !formData.package.trim()) {
      alert("Please provide company name and salary package.");
      return;
    }

    try {
      if (editingDrive) {
        const res = await fetch(`http://localhost:5000/api/admin/placements/${encodeURIComponent(editingDrive.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Placement drive details updated successfully in database!");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/admin/placements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("New campus recruitment drive saved in database!");
        }
      }
    } catch (err) {
      console.error("Error saving placement drive:", err);
      if (editingDrive) {
        setDrivesList(
          drivesList.map((d) =>
            d.id === editingDrive.id ? { ...d, ...formData } : d
          )
        );
      } else {
        const newDrive = {
          id: Date.now(),
          ...formData,
        };
        setDrivesList([newDrive, ...drivesList]);
      }
    }

    fetchPlacements();
    setShowModal(false);
    setEditingDrive(null);
  };

  const handleEdit = (item) => {
    setEditingDrive(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (id, company) => {
    if (window.confirm(`Are you sure you want to remove the placement drive for ${company}?`)) {
      try {
        await fetch(`http://localhost:5000/api/admin/placements/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        fetchPlacements();
      } catch (err) {
        console.error("Error deleting placement drive:", err);
        setDrivesList(drivesList.filter((d) => d.id !== id));
      }
    }
  };

  return (
    <div className="placements-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Training & Placement Management</h1>
          <span>Manage corporate recruitment drives, CTC packages, eligibility cutoffs, and shortlisted candidates.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingDrive(null);
            setFormData({
              company: "",
              role: "",
              package: "",
              eligible: "IT, CE (Min 6.5 CPI)",
              date: "",
              status: "Upcoming",
              registered: 0,
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Add Company Drive
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <BriefcaseBusiness size={30} />
          <h2>58+</h2>
          <span>Corporate Recruiters</span>
        </div>

        <div className="stat-card green">
          <h2>412</h2>
          <span>Students Placed</span>
        </div>

        <div className="stat-card orange">
          <h2>18.5 LPA</h2>
          <span>Highest CTC Offered</span>
        </div>

        <div className="stat-card purple">
          <h2>6.8 LPA</h2>
          <span>Average Package</span>
        </div>
      </div>

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search company, job role, or branch eligibility..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="small text-muted">Status:</span>
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Drives</option>
            <option value="Open">Open for Registration</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Closed">Completed / Closed</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Recruiting Company</th>
              <th>Job Designation</th>
              <th>Package (CTC)</th>
              <th>Branch Eligibility</th>
              <th>Drive Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredDrives.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.company}</strong></td>
                <td>{item.role}</td>
                <td><span className="badge bg-success-subtle text-success border border-success-subtle fw-bold">{item.package}</span></td>
                <td>{item.eligible}</td>
                <td>{item.date}</td>
                <td>
                  <span className={`status ${item.status.toLowerCase()}`}>
                    {item.status}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(item)}
                      title="Edit Drive"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(item.id, item.company)}
                      title="Delete Drive"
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

      {/* ADD / EDIT PLACEMENT DRIVE MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>{editingDrive ? "Edit Recruitment Drive" : "Register Corporate Placement Drive"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingDrive(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDrive} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-7">
                  <label className="form-label fw-bold">Company Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Tata Consultancy Services"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label fw-bold">Package (CTC)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 7.5 LPA"
                    value={formData.package}
                    onChange={(e) => setFormData({ ...formData, package: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold">Job Role / Designation</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Associate Software Engineer"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-7">
                  <label className="form-label fw-bold">Eligibility Criteria</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. B.E. IT & CE (Min 6.5 CPI)"
                    value={formData.eligible}
                    onChange={(e) => setFormData({ ...formData, eligible: e.target.value })}
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label fw-bold">Drive Date</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 15 Aug 2026"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold">Drive Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option>Open</option>
                  <option>Upcoming</option>
                  <option>Closed</option>
                </select>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingDrive(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingDrive ? "Save Changes" : "Publish Drive"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPlacements;
