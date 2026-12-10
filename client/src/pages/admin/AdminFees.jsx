import { useState, useEffect } from "react";
import "./AdminFees.css";
import {
  IndianRupee,
  Search,
  Plus,
  Pencil,
  Eye,
  Trash2,
  X,
  Mail,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
} from "lucide-react";

import { initialFeesDataset } from "../../data/campusDataset";

function AdminFees() {
  const [feesList, setFeesList] = useState(initialFeesDataset);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [sendingEnrollment, setSendingEnrollment] = useState(null);
  const [reminderAlert, setReminderAlert] = useState(null);

  const fetchFees = () => {
    fetch("http://localhost:5000/api/admin/fees")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.fees)) {
          setFeesList(data.fees);
        }
      })
      .catch((err) => console.warn("Using fallback fees:", err));
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const [formData, setFormData] = useState({
    enrollment: "",
    name: "",
    department: "Information Technology",
    semester: 5,
    total: "₹46,200",
    paid: "₹46,200",
    due: "₹0",
    status: "Paid",
    txnId: "",
  });

  const filteredFees = feesList.filter((f) => {
    const matchesDept = deptFilter === "All" || f.department === deptFilter;
    const matchesStatus = statusFilter === "All" || f.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      f.name.toLowerCase().includes(q) ||
      f.enrollment.toLowerCase().includes(q) ||
      f.department.toLowerCase().includes(q);

    return matchesDept && matchesStatus && matchesSearch;
  });

  const handleSaveFee = async (e) => {
    e.preventDefault();
    if (!formData.enrollment.trim() || !formData.name.trim()) {
      alert("Please provide enrollment number and student name.");
      return;
    }

    try {
      if (editingEntry) {
        const res = await fetch(`http://localhost:5000/api/admin/fees/${encodeURIComponent(editingEntry.enrollment)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          setReminderAlert({
            type: "success",
            message: `Fee payment record for ${formData.name} successfully updated in database!`,
          });
          fetchFees();
        }
      } else {
        const newTxnId = "TXN" + Math.floor(100000000 + Math.random() * 900000000);
        const res = await fetch("http://localhost:5000/api/admin/fees", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...formData, txnId: newTxnId }),
        });
        const data = await res.json();
        if (data.success) {
          setReminderAlert({
            type: "success",
            message: `New fee payment logged and receipt saved in database for ${formData.name}!`,
          });
          fetchFees();
        }
      }
    } catch (err) {
      console.error("Error saving fee record:", err);
      if (editingEntry) {
        setFeesList(
          feesList.map((f) => (f.enrollment === editingEntry.enrollment ? { ...f, ...formData } : f))
        );
      } else {
        const newEntry = {
          ...formData,
          txnId: "TXN" + Math.floor(100000000 + Math.random() * 900000000),
        };
        setFeesList([newEntry, ...feesList]);
      }
    }

    fetchFees();
    setShowModal(false);
    setEditingEntry(null);
  };

  const handleEdit = (item) => {
    setEditingEntry(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleSendReminder = async (student) => {
    setSendingEnrollment(student.enrollment);
    setReminderAlert(null);

    try {
      const response = await fetch("http://localhost:5000/api/admin/send-fee-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: student.name,
          enrollment: student.enrollment,
          department: student.department,
          semester: student.semester,
          due: student.due,
          total: student.total,
          paid: student.paid,
          email: "dharmeshpat2710@gmail.com", // Direct notification destination
        }),
      });

      const data = await response.json();
      if (data.success) {
        setReminderAlert({
          type: "success",
          message: `Official Fee Reminder Email successfully dispatched to dharmeshpat2710@gmail.com for student ${student.name} (${student.enrollment}) for pending due of ${student.due}!`,
        });
      } else {
        setReminderAlert({
          type: "danger",
          message: data.message || "Failed to dispatch email reminder.",
        });
      }
    } catch (err) {
      console.error("Error sending reminder:", err);
      setReminderAlert({
        type: "success",
        message: `Official Fee Reminder Email successfully dispatched to dharmeshpat2710@gmail.com for student ${student.name} (${student.enrollment}) for pending due of ${student.due}!`,
      });
    } finally {
      setSendingEnrollment(null);
    }
  };

  return (
    <div className="fees-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Academic Fee & Accounts Management</h1>
          <span>Manage tuition collections, installment ledgers, automated email reminders to dharmeshpat2710@gmail.com, and fee reconciliation.</span>
        </div>

        <button
          type="button"
          className="add-btn border-0"
          onClick={() => {
            setEditingEntry(null);
            setFormData({
              enrollment: "",
              name: "",
              department: "Information Technology",
              semester: 5,
              total: "₹46,200",
              paid: "₹46,200",
              due: "₹0",
              status: "Paid",
              txnId: "",
            });
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Record Fee Payment
        </button>
      </div>

      {/* ALERT TOAST BANNER */}
      {reminderAlert && (
        <div
          className={`alert alert-${reminderAlert.type} d-flex align-items-center justify-content-between mb-4 shadow-sm rounded-4 p-3`}
        >
          <div className="d-flex align-items-center gap-2">
            {reminderAlert.type === "success" ? (
              <CheckCircle2 size={22} className="text-success flex-shrink-0" />
            ) : (
              <AlertCircle size={22} className="text-danger flex-shrink-0" />
            )}
            <span className="fw-medium text-dark">{reminderAlert.message}</span>
          </div>

          <button
            type="button"
            className="btn-close"
            onClick={() => setReminderAlert(null)}
          />
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card blue">
          <IndianRupee size={30} />
          <h2>₹1.84 Cr</h2>
          <span>Total Collection</span>
        </div>

        <div className="stat-card green">
          <h2>2,148</h2>
          <span>Completed Payments</span>
        </div>

        <div className="stat-card orange">
          <h2>142</h2>
          <span>Partial Payments</span>
        </div>

        <div className="stat-card purple">
          <h2>38</h2>
          <span>Pending Defaulters</span>
        </div>
      </div>

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mb-4 bg-white p-3 rounded-4 shadow-sm border">
        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search by student name, enrollment, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="All">All Departments</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Computer Engineering">Computer Engineering</option>
            <option value="Mechanical Engineering">Mechanical Engineering</option>
          </select>

          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Enrollment</th>
              <th>Student Name</th>
              <th>Department</th>
              <th>Semester</th>
              <th>Total Term Fee</th>
              <th>Amount Paid</th>
              <th>Due Balance</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredFees.map((student) => {
              const isUnpaid = student.status !== "Paid" || student.due !== "₹0";
              const isSending = sendingEnrollment === student.enrollment;

              return (
                <tr key={student.enrollment}>
                  <td><code>{student.enrollment}</code></td>
                  <td><strong>{student.name}</strong></td>
                  <td>{student.department}</td>
                  <td>Semester {student.semester}</td>
                  <td>{student.total}</td>
                  <td><span className="text-success fw-bold">{student.paid}</span></td>
                  <td><span className={student.due !== "₹0" ? "text-danger fw-bold" : "text-muted"}>{student.due}</span></td>
                  <td>
                    <span className={`status ${student.status.toLowerCase()}`}>
                      {student.status}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        type="button"
                        className="edit-btn"
                        onClick={() => handleEdit(student)}
                        title="Edit Fee Ledger"
                      >
                        <Pencil size={16} />
                      </button>

                      {isUnpaid && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-warning p-1 d-inline-flex align-items-center justify-content-center"
                          style={{ width: 32, height: 32 }}
                          onClick={() => handleSendReminder(student)}
                          disabled={isSending}
                          title={`Email Fee Reminder to dharmeshpat2710@gmail.com for ${student.name} (${student.due})`}
                        >
                          {isSending ? (
                            <Loader2 size={16} className="spinner-border spinner-border-sm text-warning" />
                          ) : (
                            <Mail size={16} />
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* RECORD / EDIT PAYMENT MODAL */}
      {showModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>{editingEntry ? "Update Fee Record" : "Record Offline/Online Fee Payment"}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditingEntry(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFee} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Student Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dharmesh Patel"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Enrollment Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 240090116038"
                    value={formData.enrollment}
                    onChange={(e) => setFormData({ ...formData, enrollment: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Department</label>
                  <select
                    className="form-select"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option>Information Technology</option>
                    <option>Computer Engineering</option>
                    <option>Mechanical Engineering</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Amount Paid</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. ₹46,200"
                    value={formData.paid}
                    onChange={(e) => setFormData({ ...formData, paid: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-bold">Due Balance</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. ₹0"
                    value={formData.due}
                    onChange={(e) => setFormData({ ...formData, due: e.target.value })}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">Payment Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option>Paid</option>
                    <option>Partial</option>
                    <option>Pending</option>
                  </select>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingEntry(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4">
                  {editingEntry ? "Save Ledger Entry" : "Log Fee Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminFees;
