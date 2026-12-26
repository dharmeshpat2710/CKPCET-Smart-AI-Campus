import { useState, useEffect, useCallback, useRef, useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  CreditCard,
  Wallet,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  Download,
  Info,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadFeeReceipt } from "../../utils/downloadHelper";
import "./Fees.css";

const PAYMENT_MODES = ["Online UPI", "Debit / Credit Card", "Net Banking"];

function Fees() {
  const navigate = useNavigate();
  const payDialogRef = useRef(null);
  const payTitleId = useId();

  const [feeData, setFeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showPayModal, setShowPayModal] = useState(false);
  const [paymentMode, setPaymentMode] = useState("Online UPI");
  const [isProcessing, setIsProcessing] = useState(false);
  const [payError, setPayError] = useState("");
  const [paySuccess, setPaySuccess] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchStudentFees = useCallback(async () => {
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
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/fees`, {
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
        throw new Error(data?.message || "Failed to load fee details.");
      }

      setFeeData(data);
    } catch (err) {
      setError(err.message || "Unable to connect to campus server.");
      setFeeData(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchStudentFees();
  }, [fetchStudentFees]);

  useEffect(() => {
    const dialog = payDialogRef.current;
    if (!dialog) return;
    if (showPayModal && !dialog.open) {
      dialog.showModal();
    } else if (!showPayModal && dialog.open) {
      dialog.close();
    }
  }, [showPayModal]);

  const closePayModal = () => {
    if (isProcessing) return;
    setShowPayModal(false);
    setPayError("");
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setIsProcessing(true);
    setPayError("");
    setPaySuccess("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/fees/pay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mode: paymentMode }),
      });

      if (res.status === 401 || res.status === 403) {
        setShowPayModal(false);
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected server response during demo payment.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.transaction) {
        throw new Error(data?.message || "Demo payment failed.");
      }

      setShowPayModal(false);
      setPaySuccess(
        data.message ||
          `Demo Payment confirmed (${data.transaction.txnId}). Receipt: ${data.transaction.receiptNo}.`
      );
      await fetchStudentFees();
    } catch (err) {
      setPayError(err.message || "Payment request failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadRowReceipt = (row) => {
    if (!row || row.status !== "Paid" || !row.canDownloadReceipt || !row.receiptNo) {
      return;
    }
    downloadFeeReceipt({
      receiptNo: row.receiptNo,
      studentName: feeData?.studentName || "",
      enrollment: feeData?.enrollment || "",
      department: feeData?.department || "",
      semester: row.semester,
      amount: row.amount,
      paymentMode: row.mode || "Recorded Payment",
      transactionId: row.txnId,
      date: row.date,
    });
  };

  if (loading) {
    return (
      <div className="sp-page sfees-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading fee ledger</h2>
          <p>Retrieving your semester fee summary and payment records...</p>
        </div>
      </div>
    );
  }

  if (error || !feeData) {
    return (
      <div className="sp-page sfees-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not load fee details</h2>
          <p>{error || "Fee ledger is currently unavailable."}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={fetchStudentFees}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const feeHistory = Array.isArray(feeData.feeHistory) ? feeData.feeHistory : [];
  const totalFeesNum = feeHistory.reduce(
    (sum, r) => sum + (Number(r.amountNumber) || 0),
    0
  );
  const totalPaidNum = feeHistory
    .filter((r) => r.status === "Paid")
    .reduce((sum, r) => sum + (Number(r.amountNumber) || 0), 0);
  const totalDueNum = feeHistory
    .filter((r) => r.status !== "Paid")
    .reduce((sum, r) => sum + (Number(r.amountNumber) || 0), 0);

  const isPaidAll = Boolean(feeData.isPaid) && totalDueNum === 0;
  const isOverdue = Boolean(feeData.isOverdue);
  const latestPaidRow = feeHistory.find(
    (r) => r.status === "Paid" && r.canDownloadReceipt && r.receiptNo
  );

  return (
    <div className="sp-page sfees-page">
      <header className="sp-header">
        <div>
          <p className="sp-kicker">ACCOUNTS &amp; TUITION</p>
          <h1>Fee Management</h1>
          <p className="sp-subtitle">
            View your semester fee details, reconciled balance, and verified
            payment history.
          </p>
        </div>
      </header>

      {paySuccess && (
        <div className="sp-alert sp-alert--success" role="status">
          <CheckCircle2 size={20} />
          <div>
            <strong>Demo Payment Recorded</strong>
            <div>{paySuccess}</div>
          </div>
        </div>
      )}

      <section className="sfees-summary-grid">
        <article className="sp-card sfees-summary-card">
          <Wallet size={30} aria-hidden="true" />
          <h3>Total Fees</h3>
          <p className="sfees-summary-val">
            ₹{totalFeesNum.toLocaleString("en-IN")}
          </p>
          <span>Calculated from ledger records</span>
        </article>

        <article className="sp-card sfees-summary-card sfees-summary-card--paid">
          <CheckCircle2 size={30} aria-hidden="true" />
          <h3>Total Paid</h3>
          <p className="sfees-summary-val">
            ₹{totalPaidNum.toLocaleString("en-IN")}
          </p>
          <span>Confirmed payments</span>
        </article>

        <article
          className={`sp-card sfees-summary-card ${
            isPaidAll
              ? "sfees-summary-card--paid"
              : isOverdue
                ? "sfees-summary-card--overdue"
                : "sfees-summary-card--pending"
          }`}
        >
          {isPaidAll ? (
            <CheckCircle2 size={30} aria-hidden="true" />
          ) : (
            <AlertTriangle size={30} aria-hidden="true" />
          )}
          <h3>Balance &amp; Status</h3>
          <p className="sfees-summary-val">
            {isPaidAll
              ? "Paid"
              : `₹${totalDueNum.toLocaleString("en-IN")} (${
                  isOverdue ? "Overdue" : "Pending"
                })`}
          </p>
          <span>
            {isPaidAll
              ? "All dues cleared"
              : `Due Date: ${feeData.dueDate || "10 Aug 2026"}`}
          </span>
        </article>
      </section>

      <section className="sfees-banner-card">
        <div className="sfees-banner-left">
          <CreditCard size={36} aria-hidden="true" />
          <div>
            <h2>
              {isPaidAll
                ? "All Semester Fees Cleared"
                : `${feeData.currentSemester} Tuition & Examination Fee (${
                    isOverdue ? "Overdue" : "Pending"
                  })`}
            </h2>
            <p>
              {isPaidAll
                ? "No outstanding balance for your current academic term."
                : `Due Date: ${feeData.dueDate || "10 Aug 2026"} · Payable Amount: ${feeData.termFee} · Demo Payment - no money is charged`}
            </p>
          </div>
        </div>

        {!isPaidAll ? (
          <button
            type="button"
            className="sp-btn sp-btn--light"
            onClick={() => {
              setPayError("");
              setShowPayModal(true);
            }}
          >
            <CreditCard size={18} />
            Demo Pay {feeData.termFee}
          </button>
        ) : (
          latestPaidRow && (
            <button
              type="button"
              className="sp-btn sp-btn--light"
              onClick={() => handleDownloadRowReceipt(latestPaidRow)}
            >
              <Download size={18} />
              Download Latest Receipt
            </button>
          )
        )}
      </section>

      <section className="sp-card sfees-history-card">
        <div className="sfees-history-header">
          <div>
            <h2>Payment History</h2>
            <p>Receipts are downloadable only for Paid transactions.</p>
          </div>
        </div>

        {feeHistory.length === 0 ? (
          <div className="sfees-empty">No fee records available yet.</div>
        ) : (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th className="sp-table-th">Semester</th>
                  <th className="sp-table-th">Amount</th>
                  <th className="sp-table-th">Payment / Due Date</th>
                  <th className="sp-table-th">Transaction ID</th>
                  <th className="sp-table-th">Status</th>
                  <th className="sp-table-th">Receipt</th>
                </tr>
              </thead>

              <tbody>
                {feeHistory.map((fee) => (
                  <tr className="sp-table-tr" key={fee.id || fee.txnId}>
                    <td className="sp-table-td">
                      <strong>{fee.semester}</strong>
                    </td>
                    <td className="sp-table-td">{fee.amount}</td>
                    <td className="sp-table-td">
                      <span className="sfees-date-cell">
                        <CalendarDays size={15} aria-hidden="true" />
                        {fee.date}
                      </span>
                    </td>
                    <td className="sp-table-td">
                      <code>{fee.txnId || "-"}</code>
                    </td>
                    <td className="sp-table-td">
                      <span
                        className={`sfees-badge ${
                          fee.status === "Paid"
                            ? "sfees-badge--paid"
                            : fee.status === "Overdue"
                              ? "sfees-badge--overdue"
                              : "sfees-badge--pending"
                        }`}
                      >
                        {fee.status}
                      </span>
                    </td>
                    <td className="sp-table-td">
                      {fee.status === "Paid" &&
                      fee.canDownloadReceipt &&
                      fee.receiptNo ? (
                        <button
                          type="button"
                          className="sp-btn sp-btn--secondary sp-btn--sm"
                          onClick={() => handleDownloadRowReceipt(fee)}
                        >
                          <Download size={14} />
                          Receipt
                        </button>
                      ) : (
                        <span className="sfees-no-receipt">Not available</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Demo Payment Modal (<dialog>) */}
      <dialog
        ref={payDialogRef}
        className="sfees-dialog"
        aria-labelledby={payTitleId}
        onCancel={(e) => {
          e.preventDefault();
          closePayModal();
        }}
      >
        <div className="sfees-dialog-inner">
          <div className="sfees-dialog-header">
            <h1 id={payTitleId}>Demo Fee Payment</h1>
            <button
              type="button"
              className="sfees-close-btn"
              aria-label="Close modal"
              onClick={closePayModal}
              disabled={isProcessing}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleProcessPayment} className="sfees-dialog-form">
            <div className="sp-alert sp-alert--info">
              <Info size={18} />
              <span>
                <strong>Demo Payment - no money is charged.</strong> This
                simulates a fee settlement with the campus server.
              </span>
            </div>

            <div className="sfees-field">
              <label>Student Name &amp; Enrollment</label>
              <input
                type="text"
                value={`${feeData.studentName} (${feeData.enrollment})`}
                readOnly
                disabled
              />
            </div>

            <div className="sfees-field">
              <label>Payable Term &amp; Amount (Server Verified)</label>
              <input
                type="text"
                value={`${feeData.termFee} (${feeData.currentSemester})`}
                readOnly
                disabled
              />
            </div>

            <div className="sfees-field">
              <label>Select Demo Payment Mode</label>
              <div className="sfees-mode-group">
                {PAYMENT_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`sp-btn sp-btn--sm ${
                      paymentMode === mode
                        ? "sp-btn--primary"
                        : "sp-btn--ghost"
                    }`}
                    onClick={() => setPaymentMode(mode)}
                    disabled={isProcessing}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {payError && (
              <div className="sp-alert sp-alert--error" role="alert">
                <AlertCircle size={18} />
                <span>{payError}</span>
              </div>
            )}

            <div className="sfees-dialog-footer">
              <button
                type="button"
                className="sp-btn sp-btn--ghost"
                onClick={closePayModal}
                disabled={isProcessing}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sp-btn sp-btn--primary"
                disabled={isProcessing}
              >
                {isProcessing
                  ? "Confirming..."
                  : `Confirm Demo Pay (${feeData.termFee})`}
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  );
}

export default Fees;
