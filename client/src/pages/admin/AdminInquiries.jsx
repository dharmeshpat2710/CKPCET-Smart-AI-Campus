import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Search,
  CheckCircle2,
  Trash2,
  Clock,
  Phone,
  Download,
  AlertCircle,
  Building2,
  Inbox,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminInquiries.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getInitials(name) {
  if (!name) return "CK";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

function AdminInquiries() {
  const navigate = useNavigate();

  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [mutatingId, setMutatingId] = useState("");

  const fetchInquiries = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }
    const role = storedUser?.role || localStorage.getItem("userRole");
    if (!token || (role && role !== "admin")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/inquiries`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load campus inquiries.");
      }

      const rows = Array.isArray(data.inquiries) ? data.inquiries : [];
      setInquiries(rows);
      setSelectedInquiry((prev) => {
        if (!prev) return rows[0] || null;
        return rows.find((r) => r.id === prev.id) || rows[0] || null;
      });
    } catch (err) {
      setError(err.message || "Failed to fetch inquiries from server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  const handleToggleStatus = async (inquiry) => {
    if (!inquiry || mutatingId) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const nextStatus = inquiry.status === "Unread" ? "Responded" : "Unread";
    setMutatingId(inquiry.id);
    setStatusBanner({ type: "", text: "" });

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/inquiries/${encodeURIComponent(inquiry.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update inquiry status.");
      }

      const confirmed = data.inquiry || { ...inquiry, status: nextStatus };
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiry.id ? confirmed : item))
      );
      setSelectedInquiry((prev) =>
        prev && prev.id === inquiry.id ? confirmed : prev
      );
      setStatusBanner({
        type: "success",
        text: data.message || `Inquiry marked as ${nextStatus}.`,
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Could not update inquiry status.",
      });
    } finally {
      setMutatingId("");
    }
  };

  const handleDelete = async (inquiry) => {
    if (!inquiry || mutatingId) return;
    if (
      !window.confirm(
        `Delete inquiry record from "${inquiry.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setMutatingId(inquiry.id);
    setStatusBanner({ type: "", text: "" });

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/inquiries/${encodeURIComponent(inquiry.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to delete inquiry record.");
      }

      const remaining = inquiries.filter((item) => item.id !== inquiry.id);
      setInquiries(remaining);
      setSelectedInquiry((prev) =>
        prev && prev.id === inquiry.id ? remaining[0] || null : prev
      );
      setStatusBanner({
        type: "success",
        text: data.message || "Inquiry removed from inbox.",
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Could not delete inquiry record.",
      });
    } finally {
      setMutatingId("");
    }
  };

  const handleDownloadReport = () => {
    const rowsHtml = filteredInquiries
      .map(
        (i) => `
        <tr>
          <td>${escapeHtml(i.id)}</td>
          <td><strong>${escapeHtml(i.name)}</strong></td>
          <td>${escapeHtml(i.email)}<br/>${escapeHtml(i.phone)}</td>
          <td>${escapeHtml(i.subject)}</td>
          <td>${escapeHtml(i.message)}</td>
          <td>${escapeHtml(new Date(i.receivedAt).toLocaleString("en-IN"))}</td>
          <td>${escapeHtml(i.status)}</td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CKPCET Public Inquiries Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 30px; line-height: 1.5; }
    h1 { color: #0b3c7a; margin: 0 0 4px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 9px 10px; text-align: left; font-size: 13px; vertical-align: top; }
    th { background: #0b3c7a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>C. K. Pithawala College of Engineering &amp; Technology</h1>
  <div class="meta">Public Inquiries &amp; Communications Report · Messages: ${escapeHtml(filteredInquiries.length)} · Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
  <table>
    <thead>
      <tr>
        <th>Tracking Ref</th>
        <th>Sender Name</th>
        <th>Email &amp; Phone</th>
        <th>Subject</th>
        <th>Message</th>
        <th>Received</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="7">No inquiries matching filter.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

    downloadBlob(
      `CKPCET_Inquiries_Report_${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
  };

  const categories = [
    "All",
    ...Array.from(
      new Set(inquiries.map((i) => i.subject).filter(Boolean))
    ),
  ];

  const filteredInquiries = inquiries.filter((item) => {
    const matchesCat =
      categoryFilter === "All" || item.subject === categoryFilter;
    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.name || "").toLowerCase().includes(q) ||
      (item.email || "").toLowerCase().includes(q) ||
      (item.message || "").toLowerCase().includes(q) ||
      (item.subject || "").toLowerCase().includes(q) ||
      (item.id || "").toLowerCase().includes(q);
    return matchesCat && matchesStatus && matchesSearch;
  });

  if (loading && inquiries.length === 0) {
    return (
      <div className="ainq-page">
        <div className="ainq-state" role="status">
          <div className="ainq-spinner" aria-hidden="true" />
          <p>Loading campus inquiries from database...</p>
        </div>
      </div>
    );
  }

  if (error && inquiries.length === 0) {
    return (
      <div className="ainq-page">
        <div className="ainq-state ainq-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load inquiries</h2>
          <p>{error}</p>
          <button
            type="button"
            className="ainq-btn ainq-btn--primary"
            onClick={fetchInquiries}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ainq-page">
      <header className="ainq-header">
        <div>
          <p className="ainq-kicker">Admin Portal · Central Reception Desk</p>
          <h1>Campus Inquiries Inbox</h1>
          <p className="ainq-subtitle">
            Review and respond to messages received via the public contact desk (contact@ckpcet.ac.in).
          </p>
        </div>

        <div className="ainq-header-actions">
          <button
            type="button"
            className="ainq-btn ainq-btn--outline"
            onClick={fetchInquiries}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            type="button"
            className="ainq-btn ainq-btn--primary"
            onClick={handleDownloadReport}
            disabled={filteredInquiries.length === 0}
          >
            <Download size={15} />
            Download Report
          </button>
        </div>
      </header>

      {statusBanner.text && (
        <div
          className={`ainq-banner ${
            statusBanner.type === "error" ? "ainq-banner--error" : "ainq-banner--success"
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
            className="ainq-banner-close"
            onClick={() => setStatusBanner({ type: "", text: "" })}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <section className="ainq-stats-grid" aria-label="Inquiries summary">
        <div className="ainq-stat-card">
          <span className="ainq-stat-label">Total Inquiries</span>
          <strong className="ainq-stat-value">{inquiries.length}</strong>
        </div>
        <div className="ainq-stat-card">
          <span className="ainq-stat-label">Pending / Unread</span>
          <strong className="ainq-stat-value ainq-stat-value--red">
            {inquiries.filter((i) => i.status === "Unread").length}
          </strong>
        </div>
        <div className="ainq-stat-card">
          <span className="ainq-stat-label">Responded</span>
          <strong className="ainq-stat-value ainq-stat-value--green">
            {inquiries.filter((i) => i.status === "Responded").length}
          </strong>
        </div>
        <div className="ainq-stat-card">
          <span className="ainq-stat-label">Official Inbound Desk</span>
          <strong className="ainq-stat-email">contact@ckpcet.ac.in</strong>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="ainq-toolbar">
        <div className="ainq-search-box">
          <Search size={17} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by sender, email, tracking ref, or message..."
            aria-label="Search inquiries"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="ainq-filters">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Unread">Pending / Unread</option>
            <option value="Responded">Responded</option>
          </select>
        </div>
      </div>

      {/* INBOX SPLIT VIEW */}
      {inquiries.length === 0 ? (
        <div className="ainq-state">
          <Inbox size={36} className="ainq-muted-icon" />
          <h2>No inquiries received yet</h2>
          <p>
            Messages submitted via the public Contact Us page will appear here for administrative review.
          </p>
        </div>
      ) : (
        <div className="ainq-split-grid">
          {/* LEFT STREAM */}
          <section className="ainq-stream-card" aria-label="Inbound inquiry list">
            <div className="ainq-stream-head">
              <span>
                <Inbox size={17} aria-hidden="true" /> Inbound Stream (
                {filteredInquiries.length})
              </span>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="ainq-empty-stream">
                No inquiries match your current search or filter.
              </div>
            ) : (
              <div className="ainq-stream-list">
                {filteredInquiries.map((inq) => {
                  const isSelected = selectedInquiry?.id === inq.id;
                  const isUnread = inq.status === "Unread";
                  return (
                    <button
                      type="button"
                      key={inq.id}
                      className={`ainq-item-card ${
                        isSelected ? "ainq-item--selected" : ""
                      } ${isUnread ? "ainq-item--unread" : ""}`}
                      onClick={() => setSelectedInquiry(inq)}
                    >
                      <div className="ainq-item-top">
                        <div className="ainq-sender-meta">
                          <span
                            className={`ainq-avatar ${
                              isUnread ? "ainq-avatar--red" : "ainq-avatar--blue"
                            }`}
                          >
                            {getInitials(inq.name)}
                          </span>
                          <div>
                            <strong className="ainq-sender-name">{inq.name}</strong>
                            <span className="ainq-sender-email">{inq.email}</span>
                          </div>
                        </div>

                        <span
                          className={`ainq-status-pill ${
                            isUnread ? "ainq-pill--unread" : "ainq-pill--responded"
                          }`}
                        >
                          {inq.status}
                        </span>
                      </div>

                      <div className="ainq-item-subject">{inq.subject}</div>
                      <p className="ainq-item-snippet">{inq.message}</p>

                      <div className="ainq-item-foot">
                        <code>{inq.id}</code>
                        <span>
                          <Clock size={12} aria-hidden="true" />
                          {new Date(inq.receivedAt).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* RIGHT DETAIL PANE */}
          <section className="ainq-detail-card" aria-label="Selected inquiry details">
            {selectedInquiry ? (
              <>
                <div className="ainq-detail-head">
                  <div>
                    <div className="ainq-detail-badges">
                      <span className="ainq-cat-badge">
                        {selectedInquiry.subject}
                      </span>
                      <span
                        className={`ainq-status-pill ${
                          selectedInquiry.status === "Unread"
                            ? "ainq-pill--unread"
                            : "ainq-pill--responded"
                        }`}
                      >
                        {selectedInquiry.status}
                      </span>
                    </div>
                    <h2>
                      Ref: <code>{selectedInquiry.id}</code>
                    </h2>
                  </div>

                  <span className="ainq-desk-ref">GTU Code: 009</span>
                </div>

                <div className="ainq-sender-box">
                  <div className="ainq-sender-head">
                    <span className="ainq-avatar ainq-avatar--lg ainq-avatar--blue">
                      {getInitials(selectedInquiry.name)}
                    </span>
                    <div>
                      <h3>{selectedInquiry.name}</h3>
                      <p>Public Contact Desk Submission</p>
                    </div>
                  </div>

                  <div className="ainq-contact-grid">
                    <div>
                      <Mail size={14} aria-hidden="true" />
                      <strong>Email:</strong>{" "}
                      <a href={`mailto:${selectedInquiry.email}`}>
                        {selectedInquiry.email}
                      </a>
                    </div>
                    <div>
                      <Phone size={14} aria-hidden="true" />
                      <strong>Phone:</strong>{" "}
                      <span>{selectedInquiry.phone || "Not provided"}</span>
                    </div>
                    <div>
                      <Clock size={14} aria-hidden="true" />
                      <strong>Received:</strong>{" "}
                      <span>
                        {new Date(selectedInquiry.receivedAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div>
                      <Building2 size={14} aria-hidden="true" />
                      <strong>Desk:</strong> <span>CKPCET Administration</span>
                    </div>
                  </div>
                </div>

                <div className="ainq-message-section">
                  <label>Message Body</label>
                  <div className="ainq-message-body">
                    {selectedInquiry.message}
                  </div>
                </div>

                <div className="ainq-detail-actions">
                  <div className="ainq-detail-left-btns">
                    <button
                      type="button"
                      className="ainq-btn ainq-btn--outline"
                      disabled={mutatingId === selectedInquiry.id}
                      onClick={() => handleToggleStatus(selectedInquiry)}
                    >
                      <CheckCircle2 size={15} />
                      {selectedInquiry.status === "Unread"
                        ? "Mark as Responded"
                        : "Mark as Pending"}
                    </button>

                    <button
                      type="button"
                      className="ainq-btn ainq-btn--danger"
                      disabled={mutatingId === selectedInquiry.id}
                      onClick={() => handleDelete(selectedInquiry)}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>

                  <a
                    href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(
                      `Re: ${selectedInquiry.subject} [Ref: ${selectedInquiry.id}]`
                    )}&body=${encodeURIComponent(
                      `Dear ${selectedInquiry.name},\n\nThank you for contacting C.K. Pithawala College of Engineering & Technology (GTU Code 009).\n\nIn reference to your inquiry (${selectedInquiry.id}):\n\n`
                    )}`}
                    className="ainq-btn ainq-btn--primary"
                  >
                    <Send size={15} />
                    Reply by Email
                  </a>
                </div>
              </>
            ) : (
              <div className="ainq-empty-detail">
                <Mail size={38} className="ainq-muted-icon" />
                <h3>Select an inquiry to read</h3>
                <p>Choose a message from the inbound stream to inspect or respond.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default AdminInquiries;
