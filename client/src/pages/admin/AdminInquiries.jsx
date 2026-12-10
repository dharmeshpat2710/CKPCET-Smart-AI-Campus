import { useState, useEffect } from "react";
import "./AdminInquiries.css";
import {
  Mail,
  Search,
  CheckCircle2,
  Trash2,
  Reply,
  Clock,
  User,
  Phone,
  Tag,
  Download,
  AlertCircle,
  Building2,
  Inbox,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Send,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";

function AdminInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedInquiry, setSelectedInquiry] = useState(null);

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/public/inquiries");
      const data = await res.json();
      if (data.success && data.inquiries) {
        setInquiries(data.inquiries);
        if (data.inquiries.length > 0 && !selectedInquiry) {
          setSelectedInquiry(data.inquiries[0]);
        }
      }
    } catch (err) {
      console.log("Could not fetch inquiries live, using default dataset:", err);
      const sample = [
        {
          id: "INQ_1787381969793",
          name: "Sneha Desai",
          email: "sneha.desai@gmail.com",
          phone: "+91 97243 00000",
          subject: "Training & Placements",
          message: "Requesting details on upcoming TCS and Infosys placement rounds for Sem 5 IT students.",
          receivedAt: new Date().toISOString(),
          status: "Unread",
        },
        {
          id: "INQ_1787381920948",
          name: "Dharmesh Patel",
          email: "dharmeshpat2710@gmail.com",
          phone: "+91 98765 43210",
          subject: "Admissions & ACPC",
          message: "Hello, I want to inquire regarding GTU Code 009 ACPC Round 2 cutoff for B.E. Information Technology.",
          receivedAt: new Date(Date.now() - 3600000).toISOString(),
          status: "Unread",
        },
        {
          id: "INQ_1787381800120",
          name: "Dr. Rajesh Kumar",
          email: "rajesh.kumar@ckpcet.ac.in",
          phone: "+91 98765 43211",
          subject: "Academics & GTU",
          message: "Internal continuous evaluation marksheets for B.E. Semester 5 are locked for IQAC review.",
          receivedAt: new Date(Date.now() - 86400000).toISOString(),
          status: "Responded",
        },
      ];
      setInquiries(sample);
      if (!selectedInquiry) setSelectedInquiry(sample[0]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleToggleStatus = async (id) => {
    const currentItem = inquiries.find((i) => i.id === id);
    const nextStatus = currentItem?.status === "Unread" ? "Responded" : "Unread";

    setInquiries((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: nextStatus }
          : item
      )
    );
    if (selectedInquiry?.id === id) {
      setSelectedInquiry((prev) => ({
        ...prev,
        status: nextStatus,
      }));
    }

    try {
      await fetch(`http://localhost:5000/api/public/inquiries/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (err) {
      console.warn("Live status update warning:", err);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete inquiry record from "${name}"?`)) {
      try {
        await fetch(`http://localhost:5000/api/public/inquiries/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      } catch (err) {
        console.warn("Live delete warning:", err);
      }
      const remaining = inquiries.filter((item) => item.id !== id);
      setInquiries(remaining);
      if (selectedInquiry?.id === id) {
        setSelectedInquiry(remaining[0] || null);
      }
    }
  };

  const handleExportInquiries = () => {
    const html = `<!DOCTYPE html><html><head><title>CKPCET Inbound Public Inquiries Register</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-top:15px;}th,td{border:1px solid #ccc;padding:10px;text-align:left;}th{background:#0f3460;color:#fff;}h2,h3{color:#0f3460;margin:4px 0;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><h3>Public Inquiries & Communications Register (Official Desk: contact@ckpcet.ac.in)</h3><p><strong>GTU Institute Code:</strong> 009 | <strong>Total Messages:</strong> ${inquiries.length} | <strong>Exported On:</strong> ${new Date().toLocaleString("en-IN")}</p><table><thead><tr><th>Tracking Ref</th><th>Sender Name</th><th>Email & Phone</th><th>Subject Category</th><th>Inquiry Message</th><th>Received At</th><th>Status</th></tr></thead><tbody>${inquiries.map(i => `<tr><td><code>${i.id}</code></td><td><strong>${i.name}</strong></td><td>${i.email}<br/>${i.phone}</td><td>${i.subject}</td><td>${i.message}</td><td>${new Date(i.receivedAt).toLocaleDateString()}</td><td>${i.status}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob(`CKPCET_Inquiries_Register_${new Date().toISOString().slice(0, 10)}.html`, html);
  };

  const getInitials = (name) => {
    if (!name) return "CK";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const filteredInquiries = inquiries.filter((item) => {
    const matchesCat = categoryFilter === "All" || item.subject === categoryFilter;
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q);

    return matchesCat && matchesStatus && matchesSearch;
  });

  return (
    <div className="admin-inquiries-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL · CENTRAL RECEPTION DESK</p>
          <h1>Campus Inquiries & Communications Inbox</h1>
          <span>Manage, review, and reply to all public enquiries received at official desk <strong>contact@ckpcet.ac.in</strong>.</span>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary rounded-pill px-3 fw-bold d-flex align-items-center gap-2"
            onClick={fetchInquiries}
          >
            <RefreshCw size={15} /> Refresh Feed
          </button>

          <button
            type="button"
            className="btn btn-outline-success rounded-pill px-3 fw-bold d-flex align-items-center gap-2"
            onClick={handleExportInquiries}
          >
            <Download size={15} /> Export Register PDF
          </button>
        </div>
      </div>

      {/* METRIC TILES */}
      <div className="row g-3 mb-4">
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-navy">{inquiries.length}</h3>
            <small className="text-muted fw-semibold">Total Inquiries Received</small>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-danger">
              {inquiries.filter((i) => i.status === "Unread").length}
            </h3>
            <small className="text-muted fw-semibold">Pending / Unread</small>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-success">
              {inquiries.filter((i) => i.status === "Responded").length}
            </h3>
            <small className="text-muted fw-semibold">Responded & Resolved</small>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="p-3 bg-white rounded-4 border shadow-sm text-center">
            <h3 className="m-0 fw-bold text-primary" style={{ fontSize: "1.15rem", wordBreak: "break-all" }}>
              contact@ckpcet.ac.in
            </h3>
            <small className="text-muted fw-semibold">Official College Inbound Desk</small>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="d-flex align-items-center bg-light px-3 py-2 rounded-pill border flex-grow-1" style={{ maxWidth: 450 }}>
          <Search size={18} className="text-muted me-2 flex-shrink-0" />
          <input
            type="text"
            className="border-0 bg-transparent w-100"
            style={{ outline: "none", fontSize: "0.9rem" }}
            placeholder="Search inquiries by sender, email, ref code, or message text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Admissions & ACPC">Admissions & ACPC</option>
            <option value="Academics & GTU">Academics & GTU</option>
            <option value="Training & Placements">Training & Placements</option>
            <option value="Campus Facilities & Hostels">Campus Facilities</option>
            <option value="General Enquiry">General Enquiry</option>
          </select>

          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Unread">Pending / Unread</option>
            <option value="Responded">Responded</option>
          </select>
        </div>
      </div>

      {/* SPLIT-VIEW INBOX */}
      <div className="row g-4">
        {/* LEFT COLUMN: INQUIRIES STREAM */}
        <div className="col-lg-5">
          <div className="bg-white rounded-4 border shadow-sm p-3">
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <span className="fw-bold text-navy">
                <Inbox size={18} className="me-1 d-inline text-primary" />
                Inbound Stream ({filteredInquiries.length})
              </span>
              <span className="badge bg-light text-dark border small">
                Desk: contact@ckpcet.ac.in
              </span>
            </div>

            {loading ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                Loading inquiries from database...
              </div>
            ) : filteredInquiries.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <Mail size={32} className="text-secondary mb-2 opacity-50" />
                <p className="m-0 small">No inquiries found matching your filters.</p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2" style={{ maxHeight: "680px", overflowY: "auto" }}>
                {filteredInquiries.map((inq) => {
                  const isSelected = selectedInquiry?.id === inq.id;
                  const isUnread = inq.status === "Unread";

                  return (
                    <div
                      key={inq.id}
                      className={`p-3 rounded-4 border transition-all cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary-subtle shadow-sm"
                          : isUnread
                          ? "bg-light border-start border-4 border-danger"
                          : "bg-white"
                      }`}
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedInquiry(inq)}
                    >
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold small flex-shrink-0"
                            style={{
                              width: 34,
                              height: 34,
                              background: isUnread ? "#dc2626" : "#0b3c7a",
                              fontSize: "0.78rem",
                            }}
                          >
                            {getInitials(inq.name)}
                          </div>
                          <div>
                            <strong className="text-navy d-block" style={{ fontSize: "0.92rem", lineHeight: 1.2 }}>
                              {inq.name}
                            </strong>
                            <span className="text-muted" style={{ fontSize: "0.76rem" }}>
                              {inq.email}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`badge ${
                            isUnread ? "bg-danger" : "bg-success-subtle text-success border border-success"
                          } small`}
                        >
                          {inq.status}
                        </span>
                      </div>

                      <div className="mb-2">
                        <span className="badge bg-light text-primary border small me-1">
                          {inq.subject}
                        </span>
                      </div>

                      <p className="text-secondary small m-0 text-truncate" style={{ maxWidth: "100%" }}>
                        "{inq.message}"
                      </p>

                      <div className="d-flex justify-content-between align-items-center small text-muted mt-2 pt-2 border-top">
                        <code>{inq.id}</code>
                        <span>
                          <Clock size={12} className="me-1 d-inline" />
                          {new Date(inq.receivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: READING PANE & ACTION DOSSIER */}
        <div className="col-lg-7">
          {selectedInquiry ? (
            <div className="bg-white rounded-4 border shadow-sm p-4 sticky-top" style={{ top: 20 }}>
              {/* HEADER */}
              <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="badge bg-primary px-3 py-1">
                      {selectedInquiry.subject}
                    </span>
                    <span
                      className={`badge ${
                        selectedInquiry.status === "Unread"
                          ? "bg-danger"
                          : "bg-success"
                      }`}
                    >
                      {selectedInquiry.status}
                    </span>
                  </div>
                  <h3 className="m-0 fw-bold text-navy" style={{ fontSize: "1.35rem" }}>
                    Inquiry Ref: <code>{selectedInquiry.id}</code>
                  </h3>
                </div>

                <div className="text-end small text-muted">
                  <div><strong>Dest:</strong> contact@ckpcet.ac.in</div>
                  <div>GTU Code: 009</div>
                </div>
              </div>

              {/* SENDER DETAILS */}
              <div className="p-3 bg-light rounded-4 border mb-4">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                    style={{
                      width: 46,
                      height: 46,
                      background: "#0b3c7a",
                      fontSize: "1rem",
                    }}
                  >
                    {getInitials(selectedInquiry.name)}
                  </div>
                  <div>
                    <h5 className="m-0 fw-bold text-navy">{selectedInquiry.name}</h5>
                    <div className="text-muted small">Inbound Public Website Contact</div>
                  </div>
                </div>

                <div className="row g-2 small">
                  <div className="col-md-6">
                    <Mail size={14} className="me-1 text-primary" />
                    <strong>Email Address:</strong>{" "}
                    <a href={`mailto:${selectedInquiry.email}`} className="text-navy fw-semibold">
                      {selectedInquiry.email}
                    </a>
                  </div>

                  <div className="col-md-6">
                    <Phone size={14} className="me-1 text-primary" />
                    <strong>Mobile Number:</strong>{" "}
                    <a href={`tel:${selectedInquiry.phone}`} className="text-navy fw-semibold">
                      {selectedInquiry.phone}
                    </a>
                  </div>

                  <div className="col-md-6">
                    <Clock size={14} className="me-1 text-primary" />
                    <strong>Received Timestamp:</strong>{" "}
                    <span>{new Date(selectedInquiry.receivedAt).toLocaleString("en-IN")}</span>
                  </div>

                  <div className="col-md-6">
                    <Building2 size={14} className="me-1 text-primary" />
                    <strong>Routed To:</strong> <span>CKPCET Admissions & Desk</span>
                  </div>
                </div>
              </div>

              {/* MESSAGE CARD */}
              <div className="mb-4">
                <label className="fw-bold small text-muted text-uppercase mb-2 d-flex align-items-center gap-1">
                  <Sparkles size={14} className="text-warning" /> Message Inquiry Body:
                </label>
                <div className="p-4 bg-white rounded-4 border-start border-4 border-primary bg-light shadow-sm">
                  <p className="m-0 text-dark leading-relaxed fs-6" style={{ whiteSpace: "pre-wrap" }}>
                    "{selectedInquiry.message}"
                  </p>
                </div>
              </div>

              {/* ACTION TOOLBAR */}
              <div className="d-flex justify-content-between align-items-center pt-3 border-top gap-2 flex-wrap">
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      selectedInquiry.status === "Unread"
                        ? "btn-outline-success"
                        : "btn-outline-secondary"
                    } rounded-pill px-3 fw-bold`}
                    onClick={() => handleToggleStatus(selectedInquiry.id)}
                  >
                    <CheckCircle2 size={14} className="me-1 d-inline" />
                    {selectedInquiry.status === "Unread" ? "Mark as Responded" : "Mark as Pending"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-bold"
                    onClick={() => handleDelete(selectedInquiry.id, selectedInquiry.name)}
                  >
                    <Trash2 size={14} className="me-1 d-inline" /> Delete Record
                  </button>
                </div>

                <a
                  href={`mailto:${selectedInquiry.email}?subject=Re: ${encodeURIComponent(
                    selectedInquiry.subject
                  )} [CKPCET Ref: ${selectedInquiry.id}]&body=Dear ${encodeURIComponent(
                    selectedInquiry.name
                  )},%0D%0A%0D%0AThank you for contacting C.K. Pithawala College of Engineering & Technology (GTU Code 009).%0D%0A%0D%0AIn reference to your inquiry (${selectedInquiry.id}):%0D%0A%0D%0A`}
                  className="btn btn-primary rounded-pill px-4 fw-bold d-inline-flex align-items-center gap-2 shadow-sm"
                >
                  <Send size={15} /> Reply via contact@ckpcet.ac.in
                </a>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-4 border shadow-sm p-5 text-center text-muted">
              <Mail size={48} className="text-secondary opacity-50 mb-3" />
              <h4>Select an Inquiry to Read</h4>
              <p className="small">Click any message in the inbound stream on the left to view the full details and respond.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminInquiries;
