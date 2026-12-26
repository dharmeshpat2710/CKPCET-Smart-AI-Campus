import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookCopy,
  Plus,
  Search,
  Pencil,
  Archive,
  X,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./AdminLibrary.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function AdminLibrary() {
  const navigate = useNavigate();

  const [booksList, setBooksList] = useState([]);
  const [issuedRecords, setIssuedRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [summary, setSummary] = useState({
    totalTitles: 0,
    archivedTitles: 0,
    totalCopies: 0,
    availableCopies: 0,
    issuedCopies: 0,
  });

  const [activeTab, setActiveTab] = useState("catalog");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [archiveFilter, setArchiveFilter] = useState("Active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });

  // Add / Edit book modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [savingBook, setSavingBook] = useState(false);
  const [bookModalError, setBookModalError] = useState("");
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    isbn: "",
    department: "",
    total: "10",
    shelf: "A1-Rack 01",
    isArchived: false,
  });

  // Issue book modal
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [issueModalError, setIssueModalError] = useState("");
  const [issueForm, setIssueForm] = useState({
    bookId: "",
    enrollment: "",
    dueDate: "",
  });

  // Archive book confirmation modal
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState("");
  const [returningId, setReturningId] = useState(null);

  const fetchLibrary = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/library`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch library catalog.");
      }

      setBooksList(Array.isArray(data.books) ? data.books : []);
      setIssuedRecords(Array.isArray(data.issuedRecords) ? data.issuedRecords : []);
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setStudentOptions(Array.isArray(data.studentOptions) ? data.studentOptions : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.message || "Failed to connect to library API.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showBookModal && !savingBook) setShowBookModal(false);
        if (showIssueModal && !issuing) setShowIssueModal(false);
        if (archiveTarget && !archiving) setArchiveTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showBookModal, savingBook, showIssueModal, issuing, archiveTarget, archiving]);

  const categoryChoices = Array.from(
    new Set([
      ...departments,
      ...booksList.map((b) => b.department).filter(Boolean),
    ])
  );

  const openAddBookModal = () => {
    setEditingBook(null);
    setBookModalError("");
    setBookForm({
      title: "",
      author: "",
      isbn: "",
      department: categoryChoices[0] || "Information Technology",
      total: "5",
      shelf: "A1-Rack 01",
      isArchived: false,
    });
    setShowBookModal(true);
  };

  const openEditBookModal = (book) => {
    setEditingBook(book);
    setBookModalError("");
    setBookForm({
      title: book.title || "",
      author: book.author || "",
      isbn: book.isbn || "",
      department: book.department || categoryChoices[0] || "Information Technology",
      total: String(book.total ?? 1),
      shelf: book.shelf || "A1-Rack 01",
      isArchived: Boolean(book.isArchived),
    });
    setShowBookModal(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const totalNum = parseInt(bookForm.total, 10);
    if (!bookForm.title.trim() || !bookForm.author.trim()) {
      setBookModalError("Book title and author are required.");
      return;
    }
    if (!Number.isFinite(totalNum) || totalNum < 1) {
      setBookModalError("Total copies must be at least 1.");
      return;
    }
    if (editingBook && totalNum < Number(editingBook.issued || 0)) {
      setBookModalError(
        `Total copies (${totalNum}) cannot be below currently issued copies (${editingBook.issued}).`
      );
      return;
    }

    setSavingBook(true);
    setBookModalError("");
    try {
      const url = editingBook
        ? `${API_BASE_URL}/admin/library/${encodeURIComponent(editingBook.id)}`
        : `${API_BASE_URL}/admin/library`;
      const res = await fetch(url, {
        method: editingBook ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: bookForm.title.trim(),
          author: bookForm.author.trim(),
          isbn: bookForm.isbn.trim(),
          department: bookForm.department.trim(),
          total: totalNum,
          shelf: bookForm.shelf.trim(),
          ...(editingBook ? { isArchived: bookForm.isArchived } : {}),
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to save book record.");
      }

      setShowBookModal(false);
      setEditingBook(null);
      setStatusBanner({ type: "success", text: data.message });
      await fetchLibrary();
    } catch (err) {
      setBookModalError(err.message || "Failed to save book record.");
    } finally {
      setSavingBook(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setArchiving(true);
    setArchiveError("");
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/library/${encodeURIComponent(archiveTarget.id)}/archive`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to archive book.");
      }

      setArchiveTarget(null);
      setStatusBanner({ type: "success", text: data.message });
      await fetchLibrary();
    } catch (err) {
      setArchiveError(err.message || "Failed to archive book.");
    } finally {
      setArchiving(false);
    }
  };

  const openIssueBookModal = () => {
    const firstAvailable = booksList.find((b) => !b.isArchived && b.available > 0);
    const defaultDue = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setIssueModalError("");
    setIssueForm({
      bookId: firstAvailable ? firstAvailable.id : "",
      enrollment: studentOptions[0]?.enrollment || "",
      dueDate: defaultDue,
    });
    setShowIssueModal(true);
  };

  const handleIssueBook = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!issueForm.bookId || !issueForm.enrollment) {
      setIssueModalError("Please select both a book and a student.");
      return;
    }

    setIssuing(true);
    setIssueModalError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/library/issue`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(issueForm),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to issue book.");
      }

      setShowIssueModal(false);
      setStatusBanner({ type: "success", text: data.message });
      await fetchLibrary();
    } catch (err) {
      setIssueModalError(err.message || "Error issuing book.");
    } finally {
      setIssuing(false);
    }
  };

  const handleReturnBook = async (issueId) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setReturningId(issueId);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/library/return/${encodeURIComponent(issueId)}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to return book.");
      }

      setStatusBanner({ type: "success", text: data.message });
      await fetchLibrary();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to return issued book.",
      });
    } finally {
      setReturningId(null);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredBooks = booksList.filter((b) => {
    const matchesArchive =
      archiveFilter === "All"
        ? true
        : archiveFilter === "Archived"
        ? b.isArchived
        : !b.isArchived;
    const matchesDept = deptFilter === "All" || b.department === deptFilter;
    const matchesSearch =
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      String(b.isbn || "").toLowerCase().includes(q);
    return matchesArchive && matchesDept && matchesSearch;
  });

  const filteredIssued = issuedRecords.filter((r) => {
    if (!q) return true;
    return (
      String(r.bookTitle || "").toLowerCase().includes(q) ||
      String(r.bookId || "").toLowerCase().includes(q) ||
      String(r.enrollment || "").toLowerCase().includes(q) ||
      String(r.studentName || "").toLowerCase().includes(q)
    );
  });

  const availableBooksForIssue = booksList.filter((b) => !b.isArchived && b.available > 0);

  return (
    <div className="alib-page">
      <div className="alib-header">
        <div>
          <p className="alib-kicker">LIBRARY &amp; CIRCULATION</p>
          <h1>Central Library &amp; Issue Ledger</h1>
          <p className="alib-subtitle">
            Server-generated catalog IDs, live shelf counts (total minus issued), and student circulation sync
          </p>
        </div>
        <div className="alib-header-actions">
          <button
            type="button"
            className="alib-btn alib-btn--outline"
            onClick={openIssueBookModal}
            disabled={availableBooksForIssue.length === 0 || studentOptions.length === 0}
          >
            <BookOpen size={16} />
            <span>Issue Book</span>
          </button>
          <button
            type="button"
            className="alib-btn alib-btn--primary"
            onClick={openAddBookModal}
          >
            <Plus size={16} />
            <span>Add New Book</span>
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`alib-banner alib-banner--${statusBanner.type || "success"}`}>
          {statusBanner.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="alib-banner-close"
            aria-label="Close message"
            onClick={() => setStatusBanner({ type: "", text: "" })}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="alib-stats-grid">
        <div className="alib-stat-card">
          <span className="alib-stat-label">Total Active Copies</span>
          <strong className="alib-stat-value">{summary.totalCopies}</strong>
          <span className="alib-stat-sub">{summary.totalTitles} active titles</span>
        </div>
        <div className="alib-stat-card">
          <span className="alib-stat-label">Available on Shelves</span>
          <strong className="alib-stat-value alib-stat-value--green">{summary.availableCopies}</strong>
          <span className="alib-stat-sub">Total minus issued</span>
        </div>
        <div className="alib-stat-card">
          <span className="alib-stat-label">Currently Issued</span>
          <strong className="alib-stat-value alib-stat-value--amber">{summary.issuedCopies}</strong>
          <span className="alib-stat-sub">Synced with student portal</span>
        </div>
        <div className="alib-stat-card">
          <span className="alib-stat-label">Archived Titles</span>
          <strong className="alib-stat-value">{summary.archivedTitles}</strong>
          <span className="alib-stat-sub">Preserved catalog records</span>
        </div>
      </div>

      <div className="alib-toolbar">
        <div className="alib-tabs" role="tablist">
          <button
            type="button"
            className={`alib-tab ${activeTab === "catalog" ? "alib-tab--active" : ""}`}
            onClick={() => setActiveTab("catalog")}
          >
            <BookCopy size={15} />
            <span>Book Catalog ({filteredBooks.length})</span>
          </button>
          <button
            type="button"
            className={`alib-tab ${activeTab === "circulation" ? "alib-tab--active" : ""}`}
            onClick={() => setActiveTab("circulation")}
          >
            <RotateCcw size={15} />
            <span>Issued &amp; Returns ({issuedRecords.length})</span>
          </button>
        </div>

        <div className="alib-toolbar-controls">
          <div className="alib-search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder={
                activeTab === "catalog"
                  ? "Search title, author, ISBN, or ID..."
                  : "Search book or student enrollment..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {activeTab === "catalog" && (
            <div className="alib-filters">
              <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {categoryChoices.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={archiveFilter} onChange={(e) => setArchiveFilter(e.target.value)}>
                <option value="Active">Active Catalog</option>
                <option value="Archived">Archived Only</option>
                <option value="All">All Records</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="alib-state">
          <div className="alib-spinner" />
          <p>Loading central library records...</p>
        </div>
      ) : error ? (
        <div className="alib-state alib-state--error">
          <AlertCircle size={32} />
          <h2>Could not load library catalog</h2>
          <p>{error}</p>
          <button type="button" className="alib-btn alib-btn--primary" onClick={fetchLibrary}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : activeTab === "catalog" ? (
        filteredBooks.length === 0 ? (
          <div className="alib-state">
            <BookCopy size={34} className="alib-muted-icon" />
            <h2>No books match your filter</h2>
            <p>Add a new book or clear your category/archive filters.</p>
          </div>
        ) : (
          <div className="alib-table-card">
            <div className="alib-table-wrap">
              <table className="alib-table">
                <thead>
                  <tr>
                    <th>Book ID &amp; ISBN</th>
                    <th>Title &amp; Author</th>
                    <th>Category</th>
                    <th>Available / Total</th>
                    <th>Shelf</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBooks.map((book) => (
                    <tr key={book.id} className={book.isArchived ? "alib-row--archived" : ""}>
                      <td>
                        <div className="alib-code">{book.id}</div>
                        <div className="alib-sub">{book.isbn || "No ISBN"}</div>
                      </td>
                      <td>
                        <div className="alib-title">{book.title}</div>
                        <div className="alib-sub">by {book.author}</div>
                      </td>
                      <td>
                        <span className="alib-chip">{book.department}</span>
                      </td>
                      <td>
                        <span
                          className={`alib-badge ${
                            book.available > 0 ? "alib-badge--green" : "alib-badge--red"
                          }`}
                        >
                          {book.available} / {book.total} avail
                        </span>
                        <div className="alib-sub">{book.issued} issued</div>
                      </td>
                      <td>{book.shelf}</td>
                      <td>
                        <span
                          className={`alib-badge ${
                            book.isArchived ? "alib-badge--slate" : "alib-badge--blue"
                          }`}
                        >
                          {book.isArchived ? "Archived" : "Active"}
                        </span>
                      </td>
                      <td>
                        <div className="alib-actions">
                          <button
                            type="button"
                            className="alib-icon-btn alib-icon-btn--edit"
                            title="Edit Book"
                            onClick={() => openEditBookModal(book)}
                          >
                            <Pencil size={15} />
                          </button>
                          {!book.isArchived && (
                            <button
                              type="button"
                              className="alib-icon-btn alib-icon-btn--archive"
                              title="Archive Book"
                              onClick={() => {
                                setArchiveTarget(book);
                                setArchiveError("");
                              }}
                            >
                              <Archive size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredIssued.length === 0 ? (
        <div className="alib-state">
          <BookOpen size={34} className="alib-muted-icon" />
          <h2>No circulation records found</h2>
          <p>Use "Issue Book" to issue copies to students.</p>
        </div>
      ) : (
        <div className="alib-table-card">
          <div className="alib-table-wrap">
            <table className="alib-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Book</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Return Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredIssued.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <div className="alib-title">{rec.studentName || rec.enrollment}</div>
                      <div className="alib-sub">{rec.enrollment}</div>
                    </td>
                    <td>
                      <div className="alib-title">{rec.bookTitle}</div>
                      <div className="alib-code">{rec.bookId}</div>
                    </td>
                    <td>{rec.issueDate}</td>
                    <td>{rec.dueDate}</td>
                    <td>{rec.returnDate || "—"}</td>
                    <td>
                      <span
                        className={`alib-badge ${
                          rec.status === "Issued" ? "alib-badge--amber" : "alib-badge--green"
                        }`}
                      >
                        {rec.status}
                      </span>
                      {rec.fine && rec.fine !== "₹0.00" && (
                        <div className="alib-sub">Fine: {rec.fine}</div>
                      )}
                    </td>
                    <td>
                      {rec.status === "Issued" ? (
                        <button
                          type="button"
                          className="alib-btn alib-btn--sm alib-btn--primary"
                          onClick={() => handleReturnBook(rec.id)}
                          disabled={returningId === rec.id}
                        >
                          <RotateCcw size={14} />
                          <span>{returningId === rec.id ? "Returning..." : "Mark Returned"}</span>
                        </button>
                      ) : (
                        <span className="alib-sub">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT BOOK MODAL */}
      {showBookModal && (
        <div
          className="alib-modal-overlay"
          onClick={() => {
            if (!savingBook) setShowBookModal(false);
          }}
        >
          <div className="alib-modal" onClick={(e) => e.stopPropagation()}>
            <div className="alib-modal-header">
              <div>
                <h2>{editingBook ? `Edit Book (${editingBook.id})` : "Add Book to Catalog"}</h2>
                <p>
                  {editingBook
                    ? `Currently issued: ${editingBook.issued} copies (available = total − issued).`
                    : "Book ID is generated automatically on the server."}
                </p>
              </div>
              <button
                type="button"
                className="alib-close-btn"
                onClick={() => {
                  if (!savingBook) setShowBookModal(false);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form className="alib-modal-body" onSubmit={handleSaveBook}>
              {bookModalError && (
                <div className="alib-banner alib-banner--error">
                  <AlertCircle size={17} />
                  <span>{bookModalError}</span>
                </div>
              )}

              <div className="alib-field">
                <label htmlFor="alib-title">Book Title *</label>
                <input
                  id="alib-title"
                  type="text"
                  placeholder="e.g., Operating System Concepts"
                  value={bookForm.title}
                  onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="alib-field-row">
                <div className="alib-field">
                  <label htmlFor="alib-author">Author(s) *</label>
                  <input
                    id="alib-author"
                    type="text"
                    placeholder="e.g., Abraham Silberschatz"
                    value={bookForm.author}
                    onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                    required
                  />
                </div>
                <div className="alib-field">
                  <label htmlFor="alib-isbn">ISBN (Optional)</label>
                  <input
                    id="alib-isbn"
                    type="text"
                    placeholder="Enter ISBN if available"
                    value={bookForm.isbn}
                    onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                  />
                </div>
              </div>

              <div className="alib-field-row">
                <div className="alib-field">
                  <label htmlFor="alib-dept">Department / Category *</label>
                  <select
                    id="alib-dept"
                    value={bookForm.department}
                    onChange={(e) => setBookForm({ ...bookForm, department: e.target.value })}
                  >
                    {categoryChoices.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="alib-field">
                  <label htmlFor="alib-shelf">Shelf Location</label>
                  <input
                    id="alib-shelf"
                    type="text"
                    placeholder="e.g., A2-Rack 04"
                    value={bookForm.shelf}
                    onChange={(e) => setBookForm({ ...bookForm, shelf: e.target.value })}
                  />
                </div>
              </div>

              <div className="alib-field-row">
                <div className="alib-field">
                  <label htmlFor="alib-total">Total Copies *</label>
                  <input
                    id="alib-total"
                    type="number"
                    min={editingBook ? Math.max(1, Number(editingBook.issued || 0)) : 1}
                    step="1"
                    value={bookForm.total}
                    onChange={(e) => setBookForm({ ...bookForm, total: e.target.value })}
                    required
                  />
                </div>
                <div className="alib-readonly-box">
                  <span>Available After Save</span>
                  <strong>
                    {Math.max(
                      0,
                      (parseInt(bookForm.total, 10) || 0) - Number(editingBook?.issued || 0)
                    )}{" "}
                    copies
                  </strong>
                </div>
              </div>

              {editingBook && editingBook.isArchived && (
                <label className="alib-checkbox-row">
                  <input
                    type="checkbox"
                    checked={!bookForm.isArchived}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isArchived: !e.target.checked })
                    }
                  />
                  <span>Restore this book back to Active Catalog</span>
                </label>
              )}

              <div className="alib-modal-footer">
                <button
                  type="button"
                  className="alib-btn alib-btn--outline"
                  onClick={() => setShowBookModal(false)}
                  disabled={savingBook}
                >
                  Cancel
                </button>
                <button type="submit" className="alib-btn alib-btn--primary" disabled={savingBook}>
                  {savingBook ? "Saving..." : editingBook ? "Save Changes" : "Add Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ISSUE BOOK TO STUDENT MODAL */}
      {showIssueModal && (
        <div
          className="alib-modal-overlay"
          onClick={() => {
            if (!issuing) setShowIssueModal(false);
          }}
        >
          <div className="alib-modal alib-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="alib-modal-header">
              <div>
                <h2>Issue Book to Student</h2>
                <p>Updates available inventory and student Library portal immediately</p>
              </div>
              <button
                type="button"
                className="alib-close-btn"
                onClick={() => {
                  if (!issuing) setShowIssueModal(false);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <form className="alib-modal-body" onSubmit={handleIssueBook}>
              {issueModalError && (
                <div className="alib-banner alib-banner--error">
                  <AlertCircle size={17} />
                  <span>{issueModalError}</span>
                </div>
              )}

              <div className="alib-field">
                <label htmlFor="alib-issue-book">Select Book *</label>
                <select
                  id="alib-issue-book"
                  value={issueForm.bookId}
                  onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
                  required
                >
                  {availableBooksForIssue.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} — {b.title} ({b.available} available)
                    </option>
                  ))}
                </select>
              </div>

              <div className="alib-field">
                <label htmlFor="alib-issue-stu">Select Student *</label>
                <select
                  id="alib-issue-stu"
                  value={issueForm.enrollment}
                  onChange={(e) => setIssueForm({ ...issueForm, enrollment: e.target.value })}
                  required
                >
                  {studentOptions.map((s) => (
                    <option key={s.enrollment} value={s.enrollment}>
                      {s.name} ({s.enrollment}) — Sem {s.semester}
                    </option>
                  ))}
                </select>
              </div>

              <div className="alib-field">
                <label htmlFor="alib-issue-due">Return Due Date *</label>
                <input
                  id="alib-issue-due"
                  type="date"
                  value={issueForm.dueDate}
                  onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
                  required
                />
              </div>

              <div className="alib-modal-footer">
                <button
                  type="button"
                  className="alib-btn alib-btn--outline"
                  onClick={() => setShowIssueModal(false)}
                  disabled={issuing}
                >
                  Cancel
                </button>
                <button type="submit" className="alib-btn alib-btn--primary" disabled={issuing}>
                  {issuing ? "Issuing..." : "Confirm Issue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRMATION MODAL */}
      {archiveTarget && (
        <div
          className="alib-modal-overlay"
          onClick={() => {
            if (!archiving) setArchiveTarget(null);
          }}
        >
          <div className="alib-modal alib-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="alib-modal-header">
              <div>
                <h2>Archive Book Record</h2>
                <p>{archiveTarget.title} ({archiveTarget.id})</p>
              </div>
              <button
                type="button"
                className="alib-close-btn"
                onClick={() => {
                  if (!archiving) setArchiveTarget(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="alib-modal-body">
              {archiveError && (
                <div className="alib-banner alib-banner--error">
                  <AlertCircle size={17} />
                  <span>{archiveError}</span>
                </div>
              )}
              <p className="alib-confirm-copy">
                Archiving hides this title from new student reservations while retaining historical
                issue records. Books with active issued copies cannot be archived until returned.
              </p>
              <div className="alib-modal-footer">
                <button
                  type="button"
                  className="alib-btn alib-btn--outline"
                  onClick={() => setArchiveTarget(null)}
                  disabled={archiving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="alib-btn alib-btn--amber"
                  onClick={handleConfirmArchive}
                  disabled={archiving}
                >
                  {archiving ? "Archiving..." : "Confirm Archive"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminLibrary;
