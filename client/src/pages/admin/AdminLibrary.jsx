import { useState, useEffect } from "react";
import "./AdminLibrary.css";
import {
  BookCopy,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  BookmarkPlus,
  BookOpen,
} from "lucide-react";

const initialBooks = [
  {
    id: "BK101",
    isbn: "978-0073523323",
    title: "Database System Concepts (7th Edition)",
    author: "Abraham Silberschatz, Henry F. Korth",
    department: "Information Technology",
    available: 8,
    total: 12,
    shelf: "A2-Rack 04",
  },
  {
    id: "BK102",
    isbn: "978-0131103627",
    title: "The C Programming Language",
    author: "Brian W. Kernighan, Dennis M. Ritchie",
    department: "Computer Engineering",
    available: 14,
    total: 18,
    shelf: "A1-Rack 02",
  },
  {
    id: "BK103",
    isbn: "978-0262033848",
    title: "Introduction to Algorithms (CLRS 3rd Edition)",
    author: "Thomas H. Cormen, Charles E. Leiserson",
    department: "Information Technology",
    available: 5,
    total: 10,
    shelf: "A3-Rack 01",
  },
  {
    id: "BK104",
    isbn: "978-0134685991",
    title: "Effective Java (3rd Edition)",
    author: "Joshua Bloch",
    department: "Computer Engineering",
    available: 9,
    total: 12,
    shelf: "A2-Rack 08",
  },
  {
    id: "BK105",
    isbn: "978-0132350884",
    title: "Clean Code: A Handbook of Agile Software Craftsmanship",
    author: "Robert C. Martin",
    department: "Software Engineering",
    available: 6,
    total: 8,
    shelf: "B1-Rack 03",
  },
  {
    id: "BK106",
    isbn: "978-0136042594",
    title: "Artificial Intelligence: A Modern Approach",
    author: "Stuart Russell, Peter Norvig",
    department: "AI & Machine Learning",
    available: 7,
    total: 10,
    shelf: "C1-Rack 05",
  },
];

function AdminLibrary() {
  const [booksList, setBooksList] = useState(initialBooks);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);

  const fetchBooks = () => {
    fetch("http://localhost:5000/api/admin/library")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.books) && data.books.length > 0) {
          setBooksList(data.books);
        }
      })
      .catch((err) => console.warn("Using fallback books:", err));
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const [formData, setFormData] = useState({
    id: "",
    isbn: "",
    title: "",
    author: "",
    department: "Information Technology",
    available: 10,
    total: 10,
    shelf: "A1-Rack 01",
  });

  const filteredBooks = booksList.filter((b) => {
    const matchesDept = deptFilter === "All" || b.department === deptFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      (b.isbn && b.isbn.toLowerCase().includes(q));

    return matchesDept && matchesSearch;
  });

  const handleSaveBook = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.id.trim()) {
      alert("Please provide Book ID and Title.");
      return;
    }

    try {
      if (editingBook) {
        const res = await fetch(`http://localhost:5000/api/admin/library/${encodeURIComponent(editingBook.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("Book inventory updated successfully in database!");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/admin/library", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          alert("New book catalog entry added to database!");
        }
      }
    } catch (err) {
      console.error("Error saving book:", err);
      if (editingBook) {
        setBooksList(
          booksList.map((b) =>
            b.id === editingBook.id ? { ...b, ...formData } : b
          )
        );
      } else {
        setBooksList([...booksList, formData]);
      }
    }

    fetchBooks();
    setShowModal(false);
    setEditingBook(null);
  };

  const handleEdit = (item) => {
    setEditingBook(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = async (id, title) => {
    if (window.confirm(`Are you sure you want to remove "${title}" (${id}) from catalog?`)) {
      try {
        await fetch(`http://localhost:5000/api/admin/library/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        fetchBooks();
      } catch (err) {
        console.error("Error deleting book:", err);
        setBooksList(booksList.filter((b) => b.id !== id));
      }
    }
  };

  const totalCopies = booksList.reduce((acc, curr) => acc + Number(curr.total), 0);
  const availableCopies = booksList.reduce((acc, curr) => acc + Number(curr.available), 0);

  return (
    <div className="library-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Central Library Inventory & Circulation</h1>
          <span>Manage barcode tracking, catalog acquisition, shelf locations, and circulation availability.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingBook(null);
            setFormData({
              id: "BK" + Math.floor(100 + Math.random() * 900),
              isbn: "978-013" + Math.floor(1000000 + Math.random() * 9000000),
              title: "",
              author: "",
              department: "Information Technology",
              available: 10,
              total: 10,
              shelf: "A1-Rack 01",
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Add New Book
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <BookCopy size={30} />
          <h2>{totalCopies}</h2>
          <span>Total Catalog Copies</span>
        </div>

        <div className="stat-card green">
          <h2>{availableCopies}</h2>
          <span>Available on Shelves</span>
        </div>

        <div className="stat-card orange">
          <h2>{totalCopies - availableCopies}</h2>
          <span>Issued to Students</span>
        </div>

        <div className="stat-card purple">
          <h2>{booksList.length}</h2>
          <span>Unique Titles</span>
        </div>
      </div>

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search catalog by title, author, ISBN, or Book ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="small text-muted">Category:</span>
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Computer Engineering">Computer Engineering</option>
            <option value="AI & Machine Learning">AI & Machine Learning</option>
            <option value="Software Engineering">Software Engineering</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Book ID & ISBN</th>
              <th>Book Title & Author</th>
              <th>Category</th>
              <th>Available / Total</th>
              <th>Shelf Location</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredBooks.map((book) => (
              <tr key={book.id}>
                <td>
                  <code>{book.id}</code>
                  <div className="text-muted small">{book.isbn}</div>
                </td>
                <td>
                  <strong>{book.title}</strong>
                  <div className="text-muted small">by {book.author}</div>
                </td>
                <td><span className="badge bg-light text-dark border">{book.department}</span></td>
                <td>
                  <span className="badge bg-success-subtle text-success border border-success-subtle fw-bold">
                    {book.available} / {book.total} Available
                  </span>
                </td>
                <td>{book.shelf}</td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(book)}
                      title="Edit Book Details"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(book.id, book.title)}
                      title="Delete Book"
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

      {/* ADD / EDIT BOOK MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 580 }}>
            <div className="profile-modal-header">
              <h2>{editingBook ? "Edit Book Record" : "Add Book to Central Library"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingBook(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <label className="form-label fw-bold">Book Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Database System Concepts"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold">Book ID</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. BK101"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Author(s)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Abraham Silberschatz"
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">ISBN</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 978-0073523323"
                    value={formData.isbn}
                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                  />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Department / Category</label>
                  <select
                    className="form-select"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option>Information Technology</option>
                    <option>Computer Engineering</option>
                    <option>AI & Machine Learning</option>
                    <option>Software Engineering</option>
                  </select>
                </div>

                <div className="col-md-3">
                  <label className="form-label fw-bold">Total Copies</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={formData.total}
                    onChange={(e) => setFormData({ ...formData, total: Number(e.target.value), available: Number(e.target.value) })}
                  />
                </div>

                <div className="col-md-3">
                  <label className="form-label fw-bold">Shelf Rack</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. A2-Rack 04"
                    value={formData.shelf}
                    onChange={(e) => setFormData({ ...formData, shelf: e.target.value })}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingBook(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingBook ? "Save Changes" : "Acquire & Catalog"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminLibrary;
