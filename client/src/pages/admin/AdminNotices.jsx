import { useState, useEffect } from "react";
import "./AdminNotices.css";
import {
  Megaphone,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Bell,
  CheckCircle2,
} from "lucide-react";

import { initialNoticesDataset } from "../../data/campusDataset";

function AdminNotices() {
  const [noticeList, setNoticeList] = useState(initialNoticesDataset);
  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);

  const fetchNotices = () => {
    fetch("http://localhost:5000/api/notices")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.notices)) {
          const normalized = data.notices.map((n, idx) => ({
            id: n.refNo || String(n.noticeId) || `NT00${idx + 1}`,
            title: n.title,
            audience: n.target === "all" ? "All" : (n.target === "student" ? "Students" : "Faculty"),
            category: n.category || "General",
            date: n.date || "August 2026",
            priority: n.priority || "Medium",
          }));
          setNoticeList(normalized);
        }
      })
      .catch((err) => console.warn("Using fallback notices:", err));
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const [formData, setFormData] = useState({
    id: "",
    title: "",
    audience: "Students",
    category: "General",
    date: "",
    priority: "High",
  });

  const filteredNotices = noticeList.filter((n) => {
    const matchesAudience =
      audienceFilter === "All" || n.audience === audienceFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      n.title.toLowerCase().includes(q) ||
      n.category.toLowerCase().includes(q) ||
      n.id.toLowerCase().includes(q);

    return matchesAudience && matchesSearch;
  });

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert("Please provide a circular title.");
      return;
    }

    try {
      if (editingNotice) {
        const res = await fetch(`http://localhost:5000/api/notices/${encodeURIComponent(editingNotice.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Circular updated successfully in MongoDB database!");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/notices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Notice published and saved in MongoDB database!");
        }
      }
    } catch (err) {
      console.error("Error saving notice:", err);
      if (editingNotice) {
        setNoticeList(noticeList.map((n) => (n.id === editingNotice.id ? { ...n, ...formData } : n)));
      } else {
        const newNotice = {
          id: "NT0" + (noticeList.length + 1).toString().padStart(2, "0"),
          ...formData,
          date: new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        };
        setNoticeList([newNotice, ...noticeList]);
      }
    }

    fetchNotices();
    setShowModal(false);
    setEditingNotice(null);
  };

  const handleEdit = (item) => {
    setEditingNotice(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (id, title) => {
    if (window.confirm(`Are you sure you want to delete notice "${title}"?`)) {
      try {
        await fetch(`http://localhost:5000/api/notices/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        fetchNotices();
      } catch (err) {
        console.error("Error deleting notice:", err);
        setNoticeList(noticeList.filter((n) => n.id !== id));
      }
    }
  };

  return (
    <div className="notices-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Campus Circulars & Notice Management</h1>
          <span>Draft, schedule, and broadcast official GTU and institutional circulars.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingNotice(null);
            setFormData({
              id: "",
              title: "",
              audience: "Students",
              category: "General",
              date: "",
              priority: "High",
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Publish Notice
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <Megaphone size={30} />
          <h2>{noticeList.length}</h2>
          <span>Total Circulars</span>
        </div>

        <div className="stat-card green">
          <h2>{noticeList.length}</h2>
          <span>Active Broadcasts</span>
        </div>

        <div className="stat-card orange">
          <h2>{noticeList.filter((n) => n.priority === "High").length}</h2>
          <span>High Priority</span>
        </div>

        <div className="stat-card purple">
          <h2>GTU</h2>
          <span>Official Channel</span>
        </div>
      </div>

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search circular by title, category, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="small text-muted">Audience:</span>
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value)}
          >
            <option value="All">All Audiences</option>
            <option value="Students">Students Only</option>
            <option value="Faculty">Faculty Only</option>
            <option value="Final Year">Final Year Placements</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Notice Title</th>
              <th>Target Audience</th>
              <th>Category</th>
              <th>Published Date</th>
              <th>Priority</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredNotices.map((notice) => (
              <tr key={notice.id}>
                <td><code>{notice.id}</code></td>
                <td><strong>{notice.title}</strong></td>
                <td><span className="badge bg-light text-dark border">{notice.audience}</span></td>
                <td><span className="badge bg-primary-subtle text-primary">{notice.category}</span></td>
                <td>{notice.date}</td>
                <td>
                  <span className={`priority ${notice.priority.toLowerCase()}`}>
                    {notice.priority}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(notice)}
                      title="Edit Notice"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(notice.id, notice.title)}
                      title="Delete Notice"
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

      {/* PUBLISH / EDIT MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>{editingNotice ? "Edit Circular" : "Publish Official Campus Notice"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingNotice(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveNotice} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold">Notice Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. GTU Mid Semester Practical Examination Circular"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Target Audience</label>
                  <select
                    className="form-select"
                    value={formData.audience}
                    onChange={(e) => setFormData({ ...formData, audience: e.target.value })}
                  >
                    <option>Students</option>
                    <option>Faculty</option>
                    <option>All</option>
                    <option>Final Year</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Category</label>
                  <select
                    className="form-select"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option>Examination</option>
                    <option>Academic</option>
                    <option>General</option>
                    <option>Placement</option>
                    <option>Library</option>
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold">Priority Level</label>
                <select
                  className="form-select"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingNotice(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingNotice ? "Save Changes" : "Broadcast Circular"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminNotices;
