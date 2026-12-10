import { useState, useEffect } from "react";
import "./FacultyMaterials.css";
import {
  FileText,
  Upload,
  Search,
  Download,
  Trash2,
  Filter,
  Plus,
  BookOpen,
  X,
  CheckCircle2,
  FileSpreadsheet,
  Presentation,
  PlusCircle,
  Edit,
} from "lucide-react";
import { downloadNoticeFile } from "../../utils/downloadHelper";

function getIcon(format) {
  if (format === "PPT") return <Presentation size={28} />;
  if (format === "XLS" || format === "Spreadsheet") return <FileSpreadsheet size={28} />;
  return <FileText size={28} />;
}

function FacultyMaterials() {
  const [materialsList, setMaterialsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);

  // Upload Form State
  const [newTitle, setNewTitle] = useState("");
  const [newCourse, setNewCourse] = useState("Advanced DBMS");
  const [newType, setNewType] = useState("Lecture Notes");
  const [newFormat, setNewFormat] = useState("PDF");

  const categories = [
    "All",
    "Lecture Notes",
    "PPT",
    "Question Papers",
    "Lab Manual",
    "Syllabus",
  ];

  const fetchMaterials = () => {
    setLoading(true);
    fetch("http://localhost:5000/api/faculty/materials")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.materials)) {
          setMaterialsList(data.materials);
        }
      })
      .catch((err) => console.warn("Using fallback materials:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  const filteredMaterials = materialsList.filter((m) => {
    const matchesCategory = activeCategory === "All" || m.type === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (m.title && m.title.toLowerCase().includes(q)) ||
      (m.course && m.course.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      alert("Please provide a title for the material.");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/faculty/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          course: newCourse,
          type: newType,
          format: newFormat,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Study material published successfully!");
        setShowUploadModal(false);
        setNewTitle("");
        fetchMaterials();
      } else {
        alert(data.message || "Failed to upload material");
      }
    } catch (err) {
      alert("Error uploading material: " + err.message);
    }
  };

  const handleOpenEdit = (item) => {
    setEditingMaterial({ ...item });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingMaterial) return;

    try {
      const id = editingMaterial.id || editingMaterial.materialId;
      const res = await fetch(`http://localhost:5000/api/faculty/materials/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingMaterial),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Study material updated successfully!");
        setShowEditModal(false);
        setEditingMaterial(null);
        fetchMaterials();
      } else {
        alert(data.message || "Failed to update material");
      }
    } catch (err) {
      alert("Error updating material: " + err.message);
    }
  };

  const handleDelete = async (item) => {
    const id = item.id || item.materialId;
    if (window.confirm(`Are you sure you want to remove "${item.title}"?`)) {
      try {
        const res = await fetch(`http://localhost:5000/api/faculty/materials/${id}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message || "Material deleted successfully!");
          fetchMaterials();
        } else {
          alert(data.message || "Failed to delete material");
        }
      } catch (err) {
        alert("Error deleting material: " + err.message);
      }
    }
  };

  return (
    <div className="faculty-materials">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">FACULTY PORTAL</p>
          <h1>Study Materials & Question Bank</h1>
          <span>Publish lecture notes, slide decks, GTU syllabus, and previous question papers.</span>
        </div>

        <button
          type="button"
          className="upload-btn border-0"
          onClick={() => setShowUploadModal(true)}
        >
          <Upload size={18} />
          Upload New Material
        </button>
      </div>

      {/* Categories & Search Filter Bar */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="d-flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn btn-sm px-3 rounded-pill fw-semibold ${
                activeCategory === cat ? "btn-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="d-flex align-items-center bg-light px-3 py-1 rounded-pill border w-100" style={{ maxWidth: 320 }}>
          <Search size={15} className="text-muted me-2" />
          <input
            type="text"
            className="border-0 bg-transparent small w-100"
            style={{ outline: "none" }}
            placeholder="Search material title or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="mt-2 text-muted fw-semibold">Loading academic materials...</p>
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-4 border text-muted">
          <BookOpen size={48} className="mb-2 opacity-50" />
          <p className="fw-semibold mb-0">No study materials match your search.</p>
        </div>
      ) : (
        <div className="materials-grid">
          {filteredMaterials.map((item) => (
            <div className="material-card" key={item.id || item.materialId}>
              <div className="material-icon">{getIcon(item.format)}</div>

              <h2>{item.title}</h2>
              <p>{item.course}</p>

              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="type">{item.type}</span>
                <small className="text-muted">{item.size}</small>
              </div>

              <small>Uploaded: {item.uploaded}</small>

              <div className="material-buttons mt-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadNoticeFile(
                      item.title,
                      item.type,
                      `Official Academic Resource: ${item.title} for ${item.course}. Format: ${item.format || item.type}. File Size: ${item.size}.`
                    )
                  }
                  title="Download File"
                >
                  <Download size={15} />
                  Download
                </button>

                <button
                  type="button"
                  className="edit-mat-btn"
                  onClick={() => handleOpenEdit(item)}
                  title="Edit Material Details"
                >
                  <Edit size={15} />
                  Edit
                </button>

                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDelete(item)}
                  title="Remove Material"
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* UPLOAD MATERIAL MODAL */}
      {showUploadModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 540 }}>
            <div className="profile-modal-header">
              <h2>Upload Academic Material</h2>
              <button className="close-btn" onClick={() => setShowUploadModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Material Document Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Unit 3: Transaction ACID Properties & WAL"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Associated Subject</label>
                  <select
                    className="form-select"
                    value={newCourse}
                    onChange={(e) => setNewCourse(e.target.value)}
                  >
                    <option>Advanced DBMS</option>
                    <option>Web Application Development</option>
                    <option>Computer Graphics</option>
                    <option>Information Technology</option>
                    <option>Computer Engineering</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Material Category</label>
                  <select
                    className="form-select"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                  >
                    <option>Lecture Notes</option>
                    <option>PPT</option>
                    <option>Question Papers</option>
                    <option>Lab Manual</option>
                    <option>Syllabus</option>
                  </select>
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">File Format</label>
                  <select
                    className="form-select"
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value)}
                  >
                    <option>PDF</option>
                    <option>PPT</option>
                    <option>XLS</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Select File</label>
                  <input type="file" className="form-control" />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  Publish Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MATERIAL MODAL */}
      {showEditModal && editingMaterial && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 540 }}>
            <div className="profile-modal-header">
              <h2>Edit Material: {editingMaterial.title}</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Material Document Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingMaterial.title}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, title: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Associated Subject</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingMaterial.course}
                    onChange={(e) => setEditingMaterial({ ...editingMaterial, course: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Category</label>
                  <select
                    className="form-select"
                    value={editingMaterial.type}
                    onChange={(e) => setEditingMaterial({ ...editingMaterial, type: e.target.value })}
                  >
                    <option>Lecture Notes</option>
                    <option>PPT</option>
                    <option>Question Papers</option>
                    <option>Lab Manual</option>
                    <option>Syllabus</option>
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small">File Format</label>
                <select
                  className="form-select"
                  value={editingMaterial.format || "PDF"}
                  onChange={(e) => setEditingMaterial({ ...editingMaterial, format: e.target.value })}
                >
                  <option>PDF</option>
                  <option>PPT</option>
                  <option>XLS</option>
                </select>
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
    </div>
  );
}

export default FacultyMaterials;