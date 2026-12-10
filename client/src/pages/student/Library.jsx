import { useState } from "react";
import "./Library.css";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  CheckCircle2,
  Search,
  Download,
  BookmarkPlus,
  Layers,
  MapPin,
} from "lucide-react";
import { libraryCatalog, borrowedBooks } from "../../data/libraryData";

function Library() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  let student = { name: "Dharmesh Patel", enrollment: "240090116038" };
  try {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) student = { ...student, ...storedUser };
  } catch (e) {}

  const categories = [
    "All",
    "Information Technology",
    "Computer Engineering",
    "AI & Machine Learning",
    "Software Engineering",
  ];

  const filteredCatalog = libraryCatalog.filter((book) => {
    const matchesCategory =
      selectedCategory === "All" || book.category === selectedCategory;

    const q = search.toLowerCase();
    const matchesSearch =
      book.title.toLowerCase().includes(q) ||
      book.author.toLowerCase().includes(q) ||
      book.isbn.toLowerCase().includes(q) ||
      book.category.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="library-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <h1>Central Library & E-Resources</h1>
          <p>Search 25,000+ catalog books, track issued items, and access GTU digital resources.</p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary rounded-pill px-4"
          onClick={() => alert(`Digital Library Card for ${student.name} (${student.enrollment}) generated successfully!`)}
        >
          <Download size={16} className="me-2 d-inline" /> Digital Library Card
        </button>
      </div>

      <div className="library-summary">
        <div className="summary-card">
          <BookOpen size={34} />
          <h3>Books Issued</h3>
          <h2>2</h2>
        </div>

        <div className="summary-card">
          <Clock3 size={34} />
          <h3>Due This Month</h3>
          <h2>2</h2>
        </div>

        <div className="summary-card">
          <CheckCircle2 size={34} />
          <h3>Returned History</h3>
          <h2>8</h2>
        </div>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="search-card mb-4">
        <div className="d-flex flex-column gap-3 w-100">
          <div className="d-flex flex-column flex-md-row gap-3">
            <div className="search-box flex-1 m-0">
              <Search size={20} />
              <input
                type="text"
                placeholder="Search catalog by title, author, category, or ISBN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="search-btn"
              onClick={() => {}}
            >
              Search Catalog
            </button>
          </div>

          <div className="d-flex gap-2 flex-wrap pt-2 border-top">
            <span className="small text-muted d-flex align-items-center me-2">
              <Layers size={14} className="me-1" /> Category:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`btn btn-sm px-3 rounded-pill ${
                  selectedCategory === cat ? "btn-primary" : "btn-light border"
                }`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CATALOG SEARCH RESULTS TABLE */}
      <div className="library-table mb-5">
        <div className="table-header">
          <div>
            <h2>Campus Library Catalog Search</h2>
            <span className="text-muted small">
              Showing {filteredCatalog.length} available title(s)
            </span>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Book Title</th>
                <th>Author(s)</th>
                <th>Category</th>
                <th>ISBN</th>
                <th>Available Copies</th>
                <th>Shelf Location</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredCatalog.map((book) => (
                <tr key={book.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <BookOpen size={16} className="text-primary flex-shrink-0" />
                      <strong>{book.title}</strong>
                    </div>
                  </td>
                  <td>{book.author}</td>
                  <td>
                    <span className="badge bg-light text-dark border">
                      {book.category}
                    </span>
                  </td>
                  <td><code>{book.isbn}</code></td>
                  <td>
                    <span className="badge bg-success-subtle text-success border border-success-subtle">
                      {book.copiesAvailable} / {book.totalCopies} Available
                    </span>
                  </td>
                  <td>
                    <small className="text-muted">
                      <MapPin size={12} className="me-1 d-inline" />
                      {book.shelf}
                    </small>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary rounded-pill px-3"
                      onClick={() =>
                        alert(`Book "${book.title}" reservation request logged for enrollment ${student.enrollment}.`)
                      }
                    >
                      <BookmarkPlus size={14} className="me-1 d-inline" /> Reserve
                    </button>
                  </td>
                </tr>
              ))}

              {filteredCatalog.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-muted">
                    No matching books found for "{search}". Try searching with a different keyword.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* BORROWED BOOKS TABLE */}
      <div className="library-table mb-5">
        <div className="table-header">
          <h2>My Issued Books</h2>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Author</th>
                <th>Category</th>
                <th>ISBN</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Fine</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {borrowedBooks.map((book) => (
                <tr key={book.id}>
                  <td><strong>{book.title}</strong></td>
                  <td>{book.author}</td>
                  <td>{book.category}</td>
                  <td><code>{book.isbn}</code></td>
                  <td>
                    <CalendarDays size={15} className="me-1 d-inline text-muted" />
                    {book.issueDate}
                  </td>
                  <td>
                    <CalendarDays size={15} className="me-1 d-inline text-muted" />
                    {book.dueDate}
                  </td>
                  <td><span className="text-success fw-bold">{book.fine}</span></td>
                  <td>
                    <span
                      className={
                        book.status === "Issued"
                          ? "status issued"
                          : "status returned"
                      }
                    >
                      {book.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DIGITAL RESOURCES */}
      <div className="resources-card">
        <h2>Digital E-Resources & Journals</h2>

        <div className="resource-grid">
          <div
            className="resource-item"
            style={{ cursor: "pointer" }}
            onClick={() => alert("Opening GTU IEEE Xplore Digital Portal...")}
          >
            <BookOpen size={30} />
            <h3>IEEE & Springer E-Books</h3>
            <p>Access 5,000+ full-text peer-reviewed computer science e-books.</p>
          </div>

          <div
            className="resource-item"
            style={{ cursor: "pointer" }}
            onClick={() => alert("Accessing National Digital Library of India (NDLI)...")}
          >
            <BookOpen size={30} />
            <h3>Research Papers & Journals</h3>
            <p>Access Scopus, Elsevier & ACM Digital Library research publications.</p>
          </div>

          <div
            className="resource-item"
            style={{ cursor: "pointer" }}
            onClick={() => alert("Opening GTU Previous Question Papers Repository...")}
          >
            <BookOpen size={30} />
            <h3>GTU Question Paper Bank</h3>
            <p>Download previous 5-year GTU semester exam papers with answer keys.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Library;