import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderOpen,
  FileText,
  Upload,
  Search,
  Download,
  Edit3,
  Trash2,
  X,
  FileSpreadsheet,
  Presentation,
  Archive,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./FacultyMaterials.css";

const ALLOWED_EXTENSIONS = [".pdf", ".ppt", ".pptx", ".docx", ".xlsx", ".zip"];
const MAX_MATERIAL_BYTES = 20 * 1024 * 1024; // 20 MB

const MATERIAL_TYPES = [
  "Lecture Notes / PPT Slides",
  "Lab Manual & Practical Codes",
  "GTU Question Bank with Solutions",
  "Reference Book Chapter / Paper",
  "Project & Case Study",
];

function getFileExtension(name) {
  const idx = String(name || "").lastIndexOf(".");
  return idx >= 0 ? String(name).slice(idx).toLowerCase() : "";
}

function formatBytesPreview(bytes) {
  const num = Number(bytes || 0);
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  if (num >= 1024) return `${Math.max(1, Math.round(num / 1024))} KB`;
  return `${num} B`;
}

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function FacultyMaterials() {
  const navigate = useNavigate();

  const [materials, setMaterials] = useState([]);
  const [assignedCourses, setAssignedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });

  const [selectedType, setSelectedType] = useState("All");
  const [selectedCourseCode, setSelectedCourseCode] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCourseCode, setNewCourseCode] = useState("");
  const [newType, setNewType] = useState(MATERIAL_TYPES[0]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  // Edit Modal State
  const [editingItem, setEditingItem] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState(MATERIAL_TYPES[0]);
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchMaterialsAndCourses = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    const role = localStorage.getItem("userRole");
    if (!token || (role && role !== "faculty")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [matRes, optRes] = await Promise.all([
        fetch(`${API_BASE_URL}/faculty/materials`, { headers }),
        fetch(`${API_BASE_URL}/faculty/options`, { headers }),
      ]);

      if (
        matRes.status === 401 ||
        matRes.status === 403 ||
        optRes.status === 401 ||
        optRes.status === 403
      ) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const [matData, optData] = await Promise.all([
        matRes.json(),
        optRes.json(),
      ]);

      if (!matRes.ok || !matData.success) {
        throw new Error(matData.message || "Unable to load study materials.");
      }

      const courseList =
        optRes.ok && optData.success && Array.isArray(optData.courses)
          ? optData.courses
          : [];

      setMaterials(Array.isArray(matData.materials) ? matData.materials : []);
      setAssignedCourses(courseList);
      setNewCourseCode((prev) => prev || courseList[0]?.code || "");
    } catch (err) {
      setError(err.message || "Failed to load materials from server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchMaterialsAndCourses();
  }, [fetchMaterialsAndCourses]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (showUploadModal && !uploading) {
        setShowUploadModal(false);
      }
      if (editingItem && !savingEdit) {
        setEditingItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showUploadModal, uploading, editingItem, savingEdit]);

  const openUploadModal = () => {
    setUploadError("");
    setNewTitle("");
    setNewType(MATERIAL_TYPES[0]);
    setNewCourseCode(assignedCourses[0]?.code || "");
    setSelectedFile(null);
    setShowUploadModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setUploadError("");
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const ext = getFileExtension(file.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setSelectedFile(null);
      setUploadError(
        "Unsupported file type. Allowed formats: PDF, PPT, PPTX, DOCX, XLSX, ZIP."
      );
      return;
    }

    if (file.size > MAX_MATERIAL_BYTES) {
      setSelectedFile(null);
      setUploadError("File exceeds the 20 MB size limit.");
      return;
    }

    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (uploading) return;

    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      setUploadError("Please enter a material title.");
      return;
    }
    if (!newCourseCode) {
      setUploadError("Please select one of your assigned courses.");
      return;
    }
    if (!selectedFile) {
      setUploadError(
        "Please select a file to upload (PDF, PPT, PPTX, DOCX, XLSX, ZIP — max 20 MB)."
      );
      return;
    }

    const ext = getFileExtension(selectedFile.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError(
        "Unsupported file type. Allowed formats: PDF, PPT, PPTX, DOCX, XLSX, ZIP."
      );
      return;
    }
    if (selectedFile.size > MAX_MATERIAL_BYTES) {
      setUploadError("File exceeds the 20 MB size limit.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setUploading(true);
    setUploadError("");
    setStatusBanner({ type: "", text: "" });

    try {
      const formData = new FormData();
      formData.append("title", cleanTitle);
      formData.append("courseCode", newCourseCode);
      formData.append("type", newType);
      formData.append("materialFile", selectedFile);

      const res = await fetch(`${API_BASE_URL}/faculty/materials`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.status === 401 || res.status === 403) {
        const errBody = await res.json().catch(() => ({}));
        if (res.status === 401) {
          clearSessionAndRedirect(navigate);
          return;
        }
        throw new Error(errBody.message || "You are not authorized for this course.");
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to upload course material.");
      }

      setMaterials((prev) => [data.material, ...prev]);
      setShowUploadModal(false);
      setStatusBanner({
        type: "success",
        text: data.message || `"${data.material?.title || cleanTitle}" uploaded successfully.`,
      });
    } catch (err) {
      setUploadError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (item) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setDownloadingId(item.id);
    setStatusBanner({ type: "", text: "" });

    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/materials/${encodeURIComponent(item.id)}/download`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401) {
        clearSessionAndRedirect(navigate);
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || "Unable to download file.");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = item.fileName || `${item.title || "material"}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to download the requested file.",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditTitle(item.title || "");
    setEditType(item.type || MATERIAL_TYPES[0]);
    setEditError("");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem || savingEdit) return;

    const cleanTitle = editTitle.trim();
    if (!cleanTitle) {
      setEditError("Material title cannot be empty.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setSavingEdit(true);
    setEditError("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/materials/${encodeURIComponent(editingItem.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: cleanTitle,
            type: editType,
          }),
        }
      );

      if (res.status === 401) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not update material.");
      }

      setMaterials((prev) =>
        prev.map((m) => (m.id === editingItem.id ? { ...m, ...data.material } : m))
      );
      setEditingItem(null);
      setStatusBanner({
        type: "success",
        text: data.message || `"${cleanTitle}" updated successfully.`,
      });
    } catch (err) {
      setEditError(err.message || "Failed to update material.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (item) => {
    if (deletingId) return;
    if (
      !window.confirm(
        `Delete "${item.title}"? Students enrolled in ${item.courseCode || item.course} will no longer be able to download it.`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setDeletingId(item.id);
    setStatusBanner({ type: "", text: "" });

    try {
      const res = await fetch(
        `${API_BASE_URL}/faculty/materials/${encodeURIComponent(item.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not delete material.");
      }

      setMaterials((prev) => prev.filter((m) => m.id !== item.id));
      setStatusBanner({
        type: "success",
        text: data.message || `"${item.title}" deleted successfully.`,
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to delete material.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const getFormatIcon = (format) => {
    const fmt = String(format || "").toUpperCase();
    if (fmt === "PPT" || fmt === "PPTX") return <Presentation size={20} />;
    if (fmt === "XLSX" || fmt === "XLS") return <FileSpreadsheet size={20} />;
    if (fmt === "ZIP") return <Archive size={20} />;
    return <FileText size={20} />;
  };

  const getFormatModifier = (format) => {
    const fmt = String(format || "").toUpperCase();
    if (fmt === "PPT" || fmt === "PPTX") return "ppt";
    if (fmt === "XLSX" || fmt === "XLS") return "xls";
    if (fmt === "ZIP") return "zip";
    if (fmt === "DOCX") return "doc";
    return "pdf";
  };

  const typeChips = ["All", ...Array.from(new Set([...MATERIAL_TYPES, ...materials.map((m) => m.type).filter(Boolean)]))];

  const filteredMaterials = materials.filter((item) => {
    const matchesType = selectedType === "All" || item.type === selectedType;
    const matchesCourse =
      selectedCourseCode === "All" || item.courseCode === selectedCourseCode;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.course || "").toLowerCase().includes(q) ||
      (item.courseCode || "").toLowerCase().includes(q) ||
      (item.fileName || "").toLowerCase().includes(q);
    return matchesType && matchesCourse && matchesQuery;
  });

  if (loading) {
    return (
      <div className="fmtr-page">
        <div className="fmtr-state" role="status">
          <div className="fmtr-spinner" aria-hidden="true" />
          <p>Loading your course materials...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fmtr-page">
        <div className="fmtr-state fmtr-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load materials</h2>
          <p>{error}</p>
          <button
            type="button"
            className="fmtr-btn fmtr-btn--primary"
            onClick={fetchMaterialsAndCourses}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fmtr-page">
      {/* HEADER */}
      <header className="fmtr-header">
        <div>
          <p className="fmtr-kicker">Academic Resources</p>
          <h1>Study Materials &amp; Notes</h1>
          <p className="fmtr-subtitle">
            Upload, organize, and share verified files with students enrolled in your assigned courses.
          </p>
        </div>

        <button
          type="button"
          className="fmtr-btn fmtr-btn--primary"
          onClick={openUploadModal}
          disabled={assignedCourses.length === 0}
          title={
            assignedCourses.length === 0
              ? "No courses assigned to your faculty account yet"
              : "Upload a new material file"
          }
        >
          <Upload size={16} />
          Upload Material
        </button>
      </header>

      {statusBanner.text && (
        <div
          className={`fmtr-banner ${
            statusBanner.type === "error" ? "fmtr-banner--error" : "fmtr-banner--success"
          }`}
          role={statusBanner.type === "error" ? "alert" : "status"}
        >
          {statusBanner.type === "error" ? (
            <AlertCircle size={17} />
          ) : (
            <CheckCircle2 size={17} />
          )}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="fmtr-banner-close"
            onClick={() => setStatusBanner({ type: "", text: "" })}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STATS STRIP */}
      <section className="fmtr-stats-row" aria-label="Material summary">
        <div className="fmtr-stat-card">
          <span className="fmtr-stat-label">Total Uploaded Files</span>
          <strong className="fmtr-stat-value">{materials.length}</strong>
        </div>
        <div className="fmtr-stat-card">
          <span className="fmtr-stat-label">Assigned Courses</span>
          <strong className="fmtr-stat-value">{assignedCourses.length}</strong>
        </div>
        <div className="fmtr-stat-card">
          <span className="fmtr-stat-label">Showing Results</span>
          <strong className="fmtr-stat-value">{filteredMaterials.length}</strong>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="fmtr-toolbar">
        <div className="fmtr-controls-top">
          <div className="fmtr-search-box">
            <Search size={16} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search material title, course, or filename..."
              aria-label="Search study materials"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="fmtr-course-filter">
            <label htmlFor="fmtr-course-select">Course:</label>
            <select
              id="fmtr-course-select"
              value={selectedCourseCode}
              onChange={(e) => setSelectedCourseCode(e.target.value)}
            >
              <option value="All">All Assigned Courses</option>
              {assignedCourses.map((course) => (
                <option key={course.code} value={course.code}>
                  {course.code} — {course.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="fmtr-filter-chips" role="tablist" aria-label="Material categories">
          {typeChips.map((typeName) => (
            <button
              key={typeName}
              type="button"
              className={`fmtr-chip ${selectedType === typeName ? "fmtr-chip--active" : ""}`}
              onClick={() => setSelectedType(typeName)}
            >
              {typeName}
            </button>
          ))}
        </div>
      </div>

      {/* MATERIALS GRID */}
      {filteredMaterials.length === 0 ? (
        <div className="fmtr-state">
          <FolderOpen size={36} className="fmtr-muted-icon" />
          <h2>
            {materials.length === 0
              ? "No study materials uploaded yet"
              : "No materials match your filters"}
          </h2>
          <p>
            {materials.length === 0
              ? assignedCourses.length > 0
                ? 'Click "Upload Material" to share notes, lab manuals, or question banks with your students.'
                : "Courses allocated to your account will enable material uploads here."
              : "Try clearing the search query or choosing another category/course."}
          </p>
        </div>
      ) : (
        <div className="fmtr-grid">
          {filteredMaterials.map((item) => {
            const fmtMod = getFormatModifier(item.format);
            const isDownloading = downloadingId === item.id;
            const isDeleting = deletingId === item.id;
            return (
              <article className="fmtr-card" key={item.id}>
                <div className="fmtr-card-top">
                  <div className={`fmtr-format-badge fmtr-format--${fmtMod}`}>
                    {getFormatIcon(item.format)}
                    <span>{item.format || "FILE"}</span>
                  </div>
                  <span className="fmtr-type-pill">{item.type || "Course Material"}</span>
                </div>

                <h3 className="fmtr-card-title">{item.title}</h3>
                <p className="fmtr-card-course">
                  {item.courseCode ? `${item.courseCode} · ` : ""}
                  {item.course}
                </p>

                <div className="fmtr-file-meta">
                  <span className="fmtr-filename" title={item.fileName}>
                    {item.fileName || "Attached file"}
                  </span>
                </div>

                <div className="fmtr-meta-row">
                  <span>{item.size || "—"}</span>
                  <span>Uploaded: {item.uploaded || "—"}</span>
                </div>

                <div className="fmtr-card-actions">
                  <button
                    type="button"
                    className="fmtr-btn fmtr-btn--secondary fmtr-btn--grow"
                    onClick={() => handleDownload(item)}
                    disabled={isDownloading || isDeleting}
                  >
                    <Download size={15} />
                    {isDownloading ? "Downloading..." : "Download"}
                  </button>

                  <button
                    type="button"
                    className="fmtr-icon-btn"
                    title="Edit details"
                    aria-label={`Edit ${item.title}`}
                    onClick={() => openEditModal(item)}
                    disabled={isDeleting}
                  >
                    <Edit3 size={16} />
                  </button>

                  <button
                    type="button"
                    className="fmtr-icon-btn fmtr-icon-btn--danger"
                    title="Delete material"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => handleDelete(item)}
                    disabled={isDeleting}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* UPLOAD MATERIAL MODAL */}
      {showUploadModal && (
        <div
          className="fmtr-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fmtr-upload-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !uploading) {
              setShowUploadModal(false);
            }
          }}
        >
          <div className="fmtr-modal">
            <div className="fmtr-modal-header">
              <div>
                <h2 id="fmtr-upload-title">Upload Study Material</h2>
                <p>Format and file size are automatically verified from your selected file.</p>
              </div>
              <button
                type="button"
                className="fmtr-close-btn"
                onClick={() => !uploading && setShowUploadModal(false)}
                aria-label="Close upload dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="fmtr-modal-body">
              {uploadError && (
                <div className="fmtr-banner fmtr-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="fmtr-field">
                <label htmlFor="fmtr-up-title">Material Title</label>
                <input
                  id="fmtr-up-title"
                  type="text"
                  placeholder="e.g. Unit 3: Normalization & B+ Trees Notes"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div className="fmtr-field">
                <label htmlFor="fmtr-up-course">Assigned Course</label>
                <select
                  id="fmtr-up-course"
                  value={newCourseCode}
                  onChange={(e) => setNewCourseCode(e.target.value)}
                  required
                >
                  {assignedCourses.length === 0 ? (
                    <option value="">No assigned courses available</option>
                  ) : (
                    assignedCourses.map((course) => (
                      <option key={course.code} value={course.code}>
                        {course.code} — {course.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="fmtr-field">
                <label htmlFor="fmtr-up-type">Material Category</label>
                <select
                  id="fmtr-up-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fmtr-field">
                <label htmlFor="fmtr-up-file">
                  Select File (PDF, PPT, PPTX, DOCX, XLSX, ZIP — max 20 MB)
                </label>
                <input
                  id="fmtr-up-file"
                  type="file"
                  accept=".pdf,.ppt,.pptx,.docx,.xlsx,.zip"
                  onChange={handleFileChange}
                />
                {selectedFile && (
                  <p className="fmtr-file-selected">
                    Selected: <strong>{selectedFile.name}</strong> (
                    {formatBytesPreview(selectedFile.size)})
                  </p>
                )}
              </div>

              <div className="fmtr-modal-footer">
                <button
                  type="button"
                  className="fmtr-btn fmtr-btn--secondary"
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="fmtr-btn fmtr-btn--primary"
                  disabled={uploading || assignedCourses.length === 0}
                >
                  {uploading ? "Uploading..." : "Upload File"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MATERIAL METADATA MODAL */}
      {editingItem && (
        <div
          className="fmtr-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fmtr-edit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingEdit) {
              setEditingItem(null);
            }
          }}
        >
          <div className="fmtr-modal">
            <div className="fmtr-modal-header">
              <div>
                <h2 id="fmtr-edit-title">Edit Material Details</h2>
                <p>
                  {editingItem.courseCode} · {editingItem.format} ({editingItem.size})
                </p>
              </div>
              <button
                type="button"
                className="fmtr-close-btn"
                onClick={() => !savingEdit && setEditingItem(null)}
                aria-label="Close edit dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="fmtr-modal-body">
              {editError && (
                <div className="fmtr-banner fmtr-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="fmtr-field">
                <label htmlFor="fmtr-ed-title">Material Title</label>
                <input
                  id="fmtr-ed-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>

              <div className="fmtr-field">
                <label htmlFor="fmtr-ed-type">Material Category</label>
                <select
                  id="fmtr-ed-type"
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fmtr-readonly-box">
                <span>Attached File:</span>
                <strong>
                  {editingItem.fileName || "Uploaded file"} ({editingItem.format} ·{" "}
                  {editingItem.size})
                </strong>
              </div>

              <div className="fmtr-modal-footer">
                <button
                  type="button"
                  className="fmtr-btn fmtr-btn--secondary"
                  onClick={() => setEditingItem(null)}
                  disabled={savingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="fmtr-btn fmtr-btn--primary"
                  disabled={savingEdit}
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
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
