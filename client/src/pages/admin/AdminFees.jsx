import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  CreditCard,
  Search,
  Mail,
  Pencil,
  Ban,
  CheckCircle2,
  X,
  Download,
  AlertCircle,
  RefreshCw,
  Plus,
  History,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminFees.css";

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

function formatInr(amount) {
  const num = Number(amount);
  return `₹${(Number.isFinite(num) ? num : 0).toLocaleString("en-IN")}`;
}

function formatTimestamp(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AdminFees() {
  const navigate = useNavigate();

  const [feesList, setFeesList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [summary, setSummary] = useState({
    totalAccounts: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
    cancelledCount: 0,
    totalBilled: 0,
    totalCollected: 0,
    totalDue: 0,
  });

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });
  const [showAuditLog, setShowAuditLog] = useState(false);

  // Edit / Record modal
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [formData, setFormData] = useState({
    enrollment: "",
    totalFee: "46200",
    paidAmount: "0",
    paymentMode: "Online UPI / Counter",
    term: "Semester 5",
    reason: "",
  });

  // Cancel fee confirmation modal (replaces permanent delete)
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  // Reminder confirmation modal
  const [reminderTarget, setReminderTarget] = useState(null);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderError, setReminderError] = useState("");

  const fetchFees = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/fees`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to load student fee ledger.");
      }

      setFeesList(Array.isArray(data.fees) ? data.fees : []);
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setStudentOptions(Array.isArray(data.studentOptions) ? data.studentOptions : []);
      setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.message || "Failed to connect to fee server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showModal && !saving) setShowModal(false);
        if (cancelTarget && !cancelling) setCancelTarget(null);
        if (reminderTarget && !sendingReminder) setReminderTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, saving, cancelTarget, cancelling, reminderTarget, sendingReminder]);

  const filteredFees = feesList.filter((f) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.enrollment.toLowerCase().includes(q) ||
      String(f.txnId || "").toLowerCase().includes(q) ||
      String(f.receiptNo || "").toLowerCase().includes(q);
    const matchesDept = deptFilter === "All" || f.department === deptFilter;
    const matchesStatus = statusFilter === "All" || f.status === statusFilter;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const openAddModal = () => {
    const firstStu = studentOptions[0] || null;
    setEditingStudent(null);
    setModalError("");
    setFormData({
      enrollment: firstStu ? firstStu.enrollment : "",
      totalFee: "46200",
      paidAmount: "0",
      paymentMode: "Online UPI / Counter",
      term: firstStu ? `Semester ${firstStu.semester}` : "Semester 5",
      reason: "",
    });
    setShowModal(true);
  };

  const openEditModal = (feeRow) => {
    setEditingStudent(feeRow);
    setModalError("");
    setFormData({
      enrollment: feeRow.enrollment,
      totalFee: String(feeRow.totalFee ?? 46200),
      paidAmount: String(feeRow.paidAmount ?? 0),
      paymentMode: feeRow.paymentMode || "Admin Counter Correction",
      term: `Semester ${feeRow.semester || 5}`,
      reason: "",
    });
    setShowModal(true);
  };

  const handleStudentSelectChange = (enr) => {
    const existingFee = feesList.find((f) => f.enrollment === enr);
    const stuOpt = studentOptions.find((s) => s.enrollment === enr);
    setFormData((prev) => ({
      ...prev,
      enrollment: enr,
      totalFee: existingFee ? String(existingFee.totalFee) : "46200",
      paidAmount: existingFee ? String(existingFee.paidAmount) : "0",
      term: stuOpt ? `Semester ${stuOpt.semester}` : prev.term,
    }));
  };

  const totalNum = Number(formData.totalFee);
  const paidNum = Number(formData.paidAmount);
  const previewDue =
    Number.isFinite(totalNum) && Number.isFinite(paidNum)
      ? Math.max(0, totalNum - paidNum)
      : 0;
  const previewStatus =
    Number.isFinite(totalNum) && Number.isFinite(paidNum)
      ? previewDue === 0
        ? "Paid"
        : paidNum > 0
        ? "Partial"
        : "Pending"
      : "Pending";

  const handleSave = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!formData.enrollment) {
      setModalError("Please select an existing student.");
      return;
    }
    if (!Number.isFinite(totalNum) || totalNum < 0) {
      setModalError("Total fee must be a valid non-negative number.");
      return;
    }
    if (!Number.isFinite(paidNum) || paidNum < 0 || paidNum > totalNum) {
      setModalError(`Paid amount must be between 0 and ${totalNum}.`);
      return;
    }

    setSaving(true);
    setModalError("");
    try {
      const targetUrl = editingStudent
        ? `${API_BASE_URL}/admin/fees/${encodeURIComponent(formData.enrollment)}/correct`
        : `${API_BASE_URL}/admin/fees`;

      const res = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enrollment: formData.enrollment,
          totalFee: totalNum,
          paidAmount: paidNum,
          paymentMode: formData.paymentMode,
          term: formData.term,
          reason: formData.reason.trim(),
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to save fee record.");
      }

      setShowModal(false);
      setStatusBanner({
        type: "success",
        text: data.message || `Fee ledger saved for ${formData.enrollment}.`,
      });
      await fetchFees();
    } catch (err) {
      setModalError(err.message || "Error saving fee ledger.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }
    if (!cancelReason.trim()) {
      setCancelError("Please enter a reason before cancelling this fee record.");
      return;
    }

    setCancelling(true);
    setCancelError("");
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/fees/${encodeURIComponent(cancelTarget.enrollment)}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason: cancelReason.trim() }),
        }
      );

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to cancel fee record.");
      }

      setCancelTarget(null);
      setCancelReason("");
      setStatusBanner({ type: "success", text: data.message });
      await fetchFees();
    } catch (err) {
      setCancelError(err.message || "Failed to cancel fee record.");
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmSendReminder = async () => {
    if (!reminderTarget) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setSendingReminder(true);
    setReminderError("");
    try {
      // Send ONLY student enrollment ID; server fetches email and due amounts from DB
      const res = await fetch(`${API_BASE_URL}/admin/send-fee-reminder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enrollment: reminderTarget.enrollment }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Email reminder dispatch failed.");
      }

      setReminderTarget(null);
      setStatusBanner({
        type: "success",
        text: data.message,
      });
      await fetchFees();
    } catch (err) {
      setReminderError(err.message || "Failed to send fee reminder.");
    } finally {
      setSendingReminder(false);
    }
  };

  const handleDownloadReport = () => {
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>CKPCET Tuition Fee Ledger Report</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; }
    h1 { color: #0b3c7a; margin: 0 0 6px; font-size: 20px; }
    .meta { color: #475569; font-size: 12px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
    th { background: #eff6ff; color: #0b3c7a; }
  </style>
</head>
<body>
  <h1>CKPCET Tuition Fee Ledger Report</h1>
  <div class="meta">Generated on ${escapeHtml(new Date().toLocaleString("en-IN"))} | Accounts: ${escapeHtml(filteredFees.length)} | Total Collected: ${escapeHtml(formatInr(summary.totalCollected))} | Total Due: ${escapeHtml(formatInr(summary.totalDue))}</div>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Student Name</th>
        <th>Department</th>
        <th>Semester</th>
        <th>Total Fee</th>
        <th>Paid Amount</th>
        <th>Due Balance</th>
        <th>Status</th>
        <th>Receipt / Txn</th>
      </tr>
    </thead>
    <tbody>
      ${filteredFees
        .map(
          (f) => `
      <tr>
        <td>${escapeHtml(f.enrollment)}</td>
        <td>${escapeHtml(f.name)}</td>
        <td>${escapeHtml(f.department)}</td>
        <td>Sem ${escapeHtml(f.semester)}</td>
        <td>${escapeHtml(formatInr(f.totalFee))}</td>
        <td>${escapeHtml(formatInr(f.paidAmount))}</td>
        <td>${escapeHtml(formatInr(f.dueAmount))}</td>
        <td>${escapeHtml(f.status)}</td>
        <td>${escapeHtml(f.receiptNo || f.txnId || "—")}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>
</body>
</html>`;
    downloadBlob(
      `CKPCET_Fee_Ledger_${new Date().toISOString().slice(0, 10)}.html`,
      htmlContent
    );
  };

  return (
    <div className="afee-page">
      <div className="afee-header">
        <div>
          <p className="afee-kicker">FINANCE &amp; ACCOUNTS</p>
          <h1>Fee Accounts &amp; Payments</h1>
          <p className="afee-subtitle">
            Server-calculated student fee balances, automated receipts, 24-hour reminder controls, and audit log
          </p>
        </div>
        <div className="afee-header-actions">
          <button
            type="button"
            className="afee-btn afee-btn--outline"
            onClick={() => setShowAuditLog((v) => !v)}
          >
            <History size={16} />
            <span>{showAuditLog ? "Hide Audit Log" : `Audit Log (${auditLogs.length})`}</span>
          </button>
          <button
            type="button"
            className="afee-btn afee-btn--outline"
            onClick={handleDownloadReport}
            disabled={loading || filteredFees.length === 0}
          >
            <Download size={16} />
            <span>Download Report</span>
          </button>
          <button
            type="button"
            className="afee-btn afee-btn--primary"
            onClick={openAddModal}
            disabled={studentOptions.length === 0}
          >
            <Plus size={16} />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`afee-banner afee-banner--${statusBanner.type || "success"}`}>
          {statusBanner.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="afee-banner-close"
            aria-label="Close message"
            onClick={() => setStatusBanner({ type: "", text: "" })}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="afee-stats-grid">
        <div className="afee-stat-card">
          <span className="afee-stat-label">Total Collected</span>
          <strong className="afee-stat-value afee-stat-value--green">
            {formatInr(summary.totalCollected)}
          </strong>
          <span className="afee-stat-sub">Of {formatInr(summary.totalBilled)} billed</span>
        </div>
        <div className="afee-stat-card">
          <span className="afee-stat-label">Pending Due</span>
          <strong className="afee-stat-value afee-stat-value--red">
            {formatInr(summary.totalDue)}
          </strong>
          <span className="afee-stat-sub">{summary.pendingCount + summary.partialCount} accounts due</span>
        </div>
        <div className="afee-stat-card">
          <span className="afee-stat-label">Fully Paid</span>
          <strong className="afee-stat-value">{summary.paidCount}</strong>
          <span className="afee-stat-sub">Of {summary.totalAccounts} ledger accounts</span>
        </div>
        <div className="afee-stat-card">
          <span className="afee-stat-label">Cancelled Records</span>
          <strong className="afee-stat-value">{summary.cancelledCount}</strong>
          <span className="afee-stat-sub">Retained with audit trail</span>
        </div>
      </div>

      {showAuditLog && (
        <div className="afee-audit-card">
          <div className="afee-audit-header">
            <h3>Fee Ledger Audit Trail (Who Changed What &amp; When)</h3>
            <button type="button" className="afee-close-btn" onClick={() => setShowAuditLog(false)}>
              <X size={16} />
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <p className="afee-audit-empty">No administrative fee changes logged yet.</p>
          ) : (
            <div className="afee-audit-list">
              {auditLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="afee-audit-item">
                  <div className="afee-audit-meta">
                    <span className="afee-audit-action">{log.action}</span>
                    <strong>{log.changedByName} ({log.changedById})</strong>
                    <span>{formatTimestamp(log.createdAt)}</span>
                  </div>
                  <p>{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="afee-toolbar">
        <div className="afee-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search by student name, enrollment, receipt, or txn ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="afee-filters">
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="afee-state">
          <div className="afee-spinner" />
          <p>Loading database fee accounts...</p>
        </div>
      ) : error ? (
        <div className="afee-state afee-state--error">
          <AlertCircle size={32} />
          <h2>Could not load fee accounts</h2>
          <p>{error}</p>
          <button type="button" className="afee-btn afee-btn--primary" onClick={fetchFees}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredFees.length === 0 ? (
        <div className="afee-state">
          <CreditCard size={34} className="afee-muted-icon" />
          <h2>No fee accounts found</h2>
          <p>Adjust your search filters or record a student fee payment.</p>
        </div>
      ) : (
        <div className="afee-table-card">
          <div className="afee-table-wrap">
            <table className="afee-table">
              <thead>
                <tr>
                  <th>Student &amp; Enrollment</th>
                  <th>Department</th>
                  <th>Total Fee</th>
                  <th>Paid Amount</th>
                  <th>Due Balance</th>
                  <th>Status</th>
                  <th>Receipt / Txn</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFees.map((f) => (
                  <tr key={f.enrollment} className={f.status === "Cancelled" ? "afee-row--cancelled" : ""}>
                    <td>
                      <div className="afee-student-name">{f.name}</div>
                      <div className="afee-student-enr">{f.enrollment} · Sem {f.semester}</div>
                    </td>
                    <td>{f.department}</td>
                    <td>{formatInr(f.totalFee)}</td>
                    <td className="afee-num--green">{formatInr(f.paidAmount)}</td>
                    <td className={f.dueAmount > 0 ? "afee-num--red" : "afee-num--muted"}>
                      {formatInr(f.dueAmount)}
                    </td>
                    <td>
                      <span
                        className={`afee-badge afee-badge--${String(f.status || "pending").toLowerCase()}`}
                      >
                        {f.status}
                      </span>
                      {f.reason && (
                        <div className="afee-reason-note" title={f.reason}>
                          {f.reason}
                        </div>
                      )}
                    </td>
                    <td>
                      {f.receiptNo || f.txnId ? (
                        <div className="afee-receipt-cell">
                          <strong>{f.receiptNo || "—"}</strong>
                          <span>{f.txnId || ""}</span>
                        </div>
                      ) : (
                        <span className="afee-num--muted">No receipt</span>
                      )}
                    </td>
                    <td>
                      <div className="afee-actions">
                        <button
                          type="button"
                          className="afee-icon-btn afee-icon-btn--edit"
                          title="Correct / Update Fee"
                          onClick={() => openEditModal(f)}
                        >
                          <Pencil size={15} />
                        </button>
                        {f.status !== "Cancelled" && (
                          <button
                            type="button"
                            className="afee-icon-btn afee-icon-btn--cancel"
                            title="Cancel Fee Record"
                            onClick={() => {
                              setCancelTarget(f);
                              setCancelReason("");
                              setCancelError("");
                            }}
                          >
                            <Ban size={15} />
                          </button>
                        )}
                        {f.dueAmount > 0 && f.status !== "Cancelled" && (
                          <button
                            type="button"
                            className="afee-icon-btn afee-icon-btn--mail"
                            title={
                              f.reminderCooldownActive
                                ? `Reminder sent ${formatTimestamp(f.lastReminderAt)} (24h cooldown)`
                                : "Send Fee Reminder Email"
                            }
                            onClick={() => {
                              setReminderTarget(f);
                              setReminderError("");
                            }}
                          >
                            <Mail size={15} />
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
      )}

      {/* RECORD / CORRECT FEE MODAL */}
      {showModal && (
        <div
          className="afee-modal-overlay"
          onClick={() => {
            if (!saving) setShowModal(false);
          }}
        >
          <div className="afee-modal" onClick={(e) => e.stopPropagation()}>
            <div className="afee-modal-header">
              <div>
                <h2>{editingStudent ? "Correct / Update Fee Account" : "Record Student Fee Payment"}</h2>
                <p>Server calculates due balance, fee status, and receipt numbers automatically.</p>
              </div>
              <button
                type="button"
                className="afee-close-btn"
                aria-label="Close modal"
                onClick={() => {
                  if (!saving) setShowModal(false);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form className="afee-modal-body" onSubmit={handleSave}>
              {modalError && (
                <div className="afee-banner afee-banner--error">
                  <AlertCircle size={17} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="afee-field">
                <label htmlFor="afee-student-select">Student Record *</label>
                {editingStudent ? (
                  <input
                    id="afee-student-select"
                    type="text"
                    value={`${editingStudent.name} (${editingStudent.enrollment})`}
                    disabled
                  />
                ) : (
                  <select
                    id="afee-student-select"
                    value={formData.enrollment}
                    onChange={(e) => handleStudentSelectChange(e.target.value)}
                    required
                  >
                    {studentOptions.map((s) => (
                      <option key={s.enrollment} value={s.enrollment}>
                        {s.name} ({s.enrollment}) — Sem {s.semester}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="afee-field-row">
                <div className="afee-field">
                  <label htmlFor="afee-total-input">Total Term Fee (₹) *</label>
                  <input
                    id="afee-total-input"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.totalFee}
                    onChange={(e) => setFormData({ ...formData, totalFee: e.target.value })}
                    required
                  />
                </div>
                <div className="afee-field">
                  <label htmlFor="afee-paid-input">Paid Amount (₹) *</label>
                  <input
                    id="afee-paid-input"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.paidAmount}
                    onChange={(e) => setFormData({ ...formData, paidAmount: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="afee-field-row">
                <div className="afee-field">
                  <label htmlFor="afee-mode-select">Payment Mode</label>
                  <select
                    id="afee-mode-select"
                    value={formData.paymentMode}
                    onChange={(e) => setFormData({ ...formData, paymentMode: e.target.value })}
                  >
                    <option value="Online UPI / Counter">Online UPI / Counter</option>
                    <option value="Net Banking / RTGS">Net Banking / RTGS</option>
                    <option value="Demand Draft / Cheque">Demand Draft / Cheque</option>
                    <option value="Admin Counter Correction">Admin Counter Correction</option>
                  </select>
                </div>
                <div className="afee-field">
                  <label htmlFor="afee-term-input">Term / Fee Period</label>
                  <input
                    id="afee-term-input"
                    type="text"
                    value={formData.term}
                    onChange={(e) => setFormData({ ...formData, term: e.target.value })}
                  />
                </div>
              </div>

              <div className="afee-field">
                <label htmlFor="afee-reason-input">Correction / Ledger Note (Saved in Audit Trail)</label>
                <input
                  id="afee-reason-input"
                  type="text"
                  placeholder="e.g., Verified challan #4821 or scholarship adjustment"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>

              <div className="afee-readonly-box">
                <div>
                  <span>Server-Calculated Due:</span>
                  <strong>{formatInr(previewDue)}</strong>
                </div>
                <div>
                  <span>Derived Status:</span>
                  <strong>{previewStatus}</strong>
                </div>
                <div>
                  <span>Receipt Number:</span>
                  <strong>Auto-generated on server</strong>
                </div>
              </div>

              <div className="afee-modal-footer">
                <button
                  type="button"
                  className="afee-btn afee-btn--outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Close
                </button>
                <button type="submit" className="afee-btn afee-btn--primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Fee Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL FEE CONFIRMATION MODAL */}
      {cancelTarget && (
        <div
          className="afee-modal-overlay"
          onClick={() => {
            if (!cancelling) setCancelTarget(null);
          }}
        >
          <div className="afee-modal afee-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="afee-modal-header">
              <div>
                <h2>Cancel Fee Record</h2>
                <p>
                  {cancelTarget.name} ({cancelTarget.enrollment})
                </p>
              </div>
              <button
                type="button"
                className="afee-close-btn"
                onClick={() => {
                  if (!cancelling) setCancelTarget(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <form className="afee-modal-body" onSubmit={handleConfirmCancel}>
              {cancelError && (
                <div className="afee-banner afee-banner--error">
                  <AlertCircle size={17} />
                  <span>{cancelError}</span>
                </div>
              )}
              <p className="afee-confirm-copy">
                Records are never permanently deleted. Cancelling marks this fee account as{" "}
                <strong>Cancelled</strong>, voids active receipts, and records this change in the
                permanent admin audit log.
              </p>
              <div className="afee-field">
                <label htmlFor="afee-cancel-reason">Cancellation Reason *</label>
                <input
                  id="afee-cancel-reason"
                  type="text"
                  placeholder="Enter reason for cancelling this record..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                />
              </div>
              <div className="afee-modal-footer">
                <button
                  type="button"
                  className="afee-btn afee-btn--outline"
                  onClick={() => setCancelTarget(null)}
                  disabled={cancelling}
                >
                  Back
                </button>
                <button type="submit" className="afee-btn afee-btn--danger" disabled={cancelling}>
                  {cancelling ? "Cancelling..." : "Confirm Cancel Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FEE REMINDER CONFIRMATION MODAL */}
      {reminderTarget && (
        <div
          className="afee-modal-overlay"
          onClick={() => {
            if (!sendingReminder) setReminderTarget(null);
          }}
        >
          <div className="afee-modal afee-modal--sm" onClick={(e) => e.stopPropagation()}>
            <div className="afee-modal-header">
              <div>
                <h2>Confirm Fee Reminder Email</h2>
                <p>Uses verified student email and balance from database</p>
              </div>
              <button
                type="button"
                className="afee-close-btn"
                onClick={() => {
                  if (!sendingReminder) setReminderTarget(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="afee-modal-body">
              {reminderError && (
                <div className="afee-banner afee-banner--error">
                  <AlertCircle size={17} />
                  <span>{reminderError}</span>
                </div>
              )}

              <div className="afee-readonly-box">
                <div>
                  <span>Student:</span>
                  <strong>{reminderTarget.name} ({reminderTarget.enrollment})</strong>
                </div>
                <div>
                  <span>Due Balance:</span>
                  <strong>{formatInr(reminderTarget.dueAmount)}</strong>
                </div>
                <div>
                  <span>Last Reminder:</span>
                  <strong>
                    {reminderTarget.lastReminderAt
                      ? formatTimestamp(reminderTarget.lastReminderAt)
                      : "None sent yet"}
                  </strong>
                </div>
              </div>

              {!reminderTarget.hasEmail && (
                <div className="afee-banner afee-banner--error">
                  <AlertCircle size={17} />
                  <span>This student does not have a valid registered email address.</span>
                </div>
              )}

              {reminderTarget.reminderCooldownActive && (
                <p className="afee-confirm-copy">
                  Note: A reminder was sent within the last 24 hours. Repeat reminders within 24
                  hours are blocked by the server.
                </p>
              )}

              <div className="afee-modal-footer">
                <button
                  type="button"
                  className="afee-btn afee-btn--outline"
                  onClick={() => setReminderTarget(null)}
                  disabled={sendingReminder}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="afee-btn afee-btn--primary"
                  onClick={handleConfirmSendReminder}
                  disabled={sendingReminder || !reminderTarget.hasEmail || reminderTarget.reminderCooldownActive}
                >
                  <Mail size={15} />
                  <span>{sendingReminder ? "Sending..." : "Send Reminder Email"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminFees;
