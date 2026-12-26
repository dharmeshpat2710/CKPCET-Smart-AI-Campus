import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  CheckCircle2,
  Search,
  BookmarkPlus,
  Layers,
  MapPin,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Library.css";

function Library() {
  const navigate = useNavigate();
  const [libraryData, setLibraryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [reservingBookId, setReservingBookId] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchLibrary = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/library`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to load library records.");
      }

      setLibraryData(data);
    } catch (err) {
      setLoadError(err.message || "Unable to connect to campus server.");
      setLibraryData(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  const handleReserve = async (bookId) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setReservingBookId(bookId);
    setActionSuccess("");
    setActionError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/library/reserve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookId }),
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to reserve book.");
      }

      setLibraryData(data);
      setActionSuccess(data.message || "Book reserved successfully.");
      setTimeout(() => setActionSuccess(""), 4500);
    } catch (err) {
      setActionError(err.message || "Could not complete reservation.");
    } finally {
      setReservingBookId("");
    }
  };

  if (loading) {
    return (
      <div className="sp-page slib-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading library catalog</h2>
          <p>Retrieving catalog titles, issued books, and your reservations...</p>
        </div>
      </div>
    );
  }

  if (loadError || !libraryData) {
    return (
      <div className="sp-page slib-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not load library</h2>
          <p>{loadError || "Library data is currently unavailable."}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={fetchLibrary}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const catalog = Array.isArray(libraryData.catalog) ? libraryData.catalog : [];
  const issuedBooks = Array.isArray(libraryData.issuedBooks)
    ? libraryData.issuedBooks
    : [];
  const stats = libraryData.stats || {
    issuedCount: 0,
    reservedCount: 0,
    returnedCount: 0,
  };

  const categories = [
    "All",
    ...Array.from(new Set(catalog.map((b) => b.category).filter(Boolean))),
  ];

  const q = search.trim().toLowerCase();
  const filteredCatalog = catalog.filter((book) => {
    const matchesCategory =
      selectedCategory === "All" || book.category === selectedCategory;
    const matchesSearch =
      !q ||
      book.title.toLowerCase().includes(q) ||
      book.author.toLowerCase().includes(q) ||
      book.isbn.toLowerCase().includes(q) ||
      book.category.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="sp-page slib-page">
      <header className="sp-header">
        <div>
          <p className="sp-kicker">CENTRAL LIBRARY</p>
          <h1>Library Catalog &amp; Issued Books</h1>
          <p className="sp-subtitle">
            Search the campus catalog, reserve available titles, and track your
            issued books.
          </p>
        </div>
      </header>

      {actionSuccess && (
        <div className="sp-alert sp-alert--success" role="status">
          <CheckCircle2 size={20} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="sp-alert sp-alert--error" role="alert">
          <AlertCircle size={20} />
          <span>{actionError}</span>
        </div>
      )}

      <section className="slib-summary-grid">
        <article className="sp-card slib-summary-card">
          <BookOpen size={30} aria-hidden="true" />
          <h3>Books Issued</h3>
          <p className="slib-summary-val">{stats.issuedCount}</p>
        </article>

        <article className="sp-card slib-summary-card">
          <Clock3 size={30} aria-hidden="true" />
          <h3>Active Reservations</h3>
          <p className="slib-summary-val">{stats.reservedCount}</p>
        </article>

        <article className="sp-card slib-summary-card">
          <CheckCircle2 size={30} aria-hidden="true" />
          <h3>Returned History</h3>
          <p className="slib-summary-val">{stats.returnedCount}</p>
        </article>
      </section>

      {/* Live Search & Category Filter */}
      <section className="sp-card slib-filter-card">
        <div className="slib-search-box">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            placeholder="Filter catalog by title, author, category, or ISBN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter library catalog"
          />
        </div>

        <div className="slib-categories">
          <span className="slib-cat-label">
            <Layers size={15} aria-hidden="true" /> Category:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`sp-btn sp-btn--sm ${
                selectedCategory === cat ? "sp-btn--primary" : "sp-btn--ghost"
              }`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Catalog Table */}
      <section className="sp-card slib-section-card">
        <div className="slib-section-header">
          <h2>Campus Library Catalog</h2>
          <span>Showing {filteredCatalog.length} title(s)</span>
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="slib-empty">
            No matching books found{q ? ` for "${search}"` : ""}.
          </div>
        ) : (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th className="sp-table-th">Book Title</th>
                  <th className="sp-table-th">Author(s)</th>
                  <th className="sp-table-th">Category</th>
                  <th className="sp-table-th">ISBN</th>
                  <th className="sp-table-th">Availability</th>
                  <th className="sp-table-th">Shelf</th>
                  <th className="sp-table-th">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCatalog.map((book) => {
                  const isBusy = reservingBookId === book.id;
                  const disabled =
                    isBusy ||
                    book.isReserved ||
                    book.isCurrentlyIssued ||
                    Number(book.copiesAvailable) <= 0;

                  let btnLabel = "Reserve";
                  if (isBusy) btnLabel = "Reserving...";
                  else if (book.isReserved) btnLabel = "Reserved";
                  else if (book.isCurrentlyIssued) btnLabel = "Issued";
                  else if (Number(book.copiesAvailable) <= 0)
                    btnLabel = "Unavailable";

                  return (
                    <tr className="sp-table-tr" key={book.id}>
                      <td className="sp-table-td">
                        <div className="slib-book-title">
                          <BookOpen size={16} aria-hidden="true" />
                          <strong>{book.title}</strong>
                        </div>
                      </td>
                      <td className="sp-table-td">{book.author}</td>
                      <td className="sp-table-td">
                        <span className="slib-cat-pill">{book.category}</span>
                      </td>
                      <td className="sp-table-td">
                        <code>{book.isbn}</code>
                      </td>
                      <td className="sp-table-td">
                        <span
                          className={`slib-avail-pill ${
                            book.copiesAvailable > 0
                              ? "slib-avail-pill--ok"
                              : "slib-avail-pill--none"
                          }`}
                        >
                          {book.copiesAvailable} / {book.totalCopies} Available
                        </span>
                      </td>
                      <td className="sp-table-td">
                        <span className="slib-shelf">
                          <MapPin size={13} aria-hidden="true" />
                          {book.shelf}
                        </span>
                      </td>
                      <td className="sp-table-td">
                        <button
                          type="button"
                          className={`sp-btn sp-btn--sm ${
                            book.isReserved
                              ? "sp-btn--ghost"
                              : "sp-btn--secondary"
                          }`}
                          disabled={disabled}
                          onClick={() => handleReserve(book.id)}
                        >
                          <BookmarkPlus size={14} />
                          {btnLabel}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Issued Books Table */}
      <section className="sp-card slib-section-card">
        <div className="slib-section-header">
          <h2>My Issued Books</h2>
          <span>{issuedBooks.length} record(s)</span>
        </div>

        {issuedBooks.length === 0 ? (
          <div className="slib-empty">
            You do not have any issued or returned book records yet.
          </div>
        ) : (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th className="sp-table-th">Book</th>
                  <th className="sp-table-th">Author</th>
                  <th className="sp-table-th">Category</th>
                  <th className="sp-table-th">ISBN</th>
                  <th className="sp-table-th">Issue Date</th>
                  <th className="sp-table-th">Due Date</th>
                  <th className="sp-table-th">Fine</th>
                  <th className="sp-table-th">Status</th>
                </tr>
              </thead>

              <tbody>
                {issuedBooks.map((book) => (
                  <tr className="sp-table-tr" key={book.id}>
                    <td className="sp-table-td">
                      <strong>{book.title}</strong>
                    </td>
                    <td className="sp-table-td">{book.author}</td>
                    <td className="sp-table-td">{book.category}</td>
                    <td className="sp-table-td">
                      <code>{book.isbn}</code>
                    </td>
                    <td className="sp-table-td">
                      <span className="slib-date">
                        <CalendarDays size={14} aria-hidden="true" />
                        {book.issueDate}
                      </span>
                    </td>
                    <td className="sp-table-td">
                      <span className="slib-date">
                        <CalendarDays size={14} aria-hidden="true" />
                        {book.dueDate}
                      </span>
                    </td>
                    <td className="sp-table-td slib-fine">{book.fine}</td>
                    <td className="sp-table-td">
                      <span
                        className={`slib-status ${
                          book.status === "Issued"
                            ? "slib-status--issued"
                            : "slib-status--returned"
                        }`}
                      >
                        {book.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Library;
