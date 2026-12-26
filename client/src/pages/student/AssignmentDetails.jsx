import { useState, useEffect, useCallback, useId } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Calendar,
  User,
  Award,
  Upload,
  CheckCircle2,
  Download,
  Eye,
  AlertCircle,
  RefreshCw,
  Lock,
} from "lucide-react";
import { API_BASE_URL, API_ORIGIN } from "../../services/api";
import "./AssignmentDetails.css";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".zip", ".rar"];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function resolveMediaUrl(rawUrl) {
  if (!rawUrl) return "";
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl;
  if (rawUrl.startsWith("/uploads/")) return `${API_ORIGIN}${rawUrl}`;
  return rawUrl;
}

function validateSelectedFile(file) {
  if (!file) {
    return "Please attach a file (PDF, DOCX, ZIP, or RAR, max 10 MB).";
  }
  const lower = String(file.name || "").toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return "Unsupported file type. Only PDF, DOCX, ZIP, or RAR files are allowed.";
  }
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "File exceeds the 10 MB size limit.";
  }
  return "";
}

function AssignmentDetails() {
  const { id, assignmentId } = useParams();
  const targetId = id || assignmentId;
  const navigate = useNavigate();
  const fileInputId = useId();
  const remarksInputId = useId();

  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchAssignment = useCallback(async () => {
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
    setNotFound(false);

    try {
      const res = await fetch(
        `${API_BASE_URL}/student/assignments/${encodeURIComponent(targetId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      if (res.status === 404) {
        setNotFound(true);
        setAssignment(null);
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.assignment) {
        throw new Error(data?.message || "Failed to load assignment details.");
      }

      setAssignment(data.assignment);
    } catch (err) {
      setLoadError(err.message || "Unable to load assignment details.");
      setAssignment(null);
    } finally {
      setLoading(false);
    }
  }, [targetId, handleUnauthorized]);

  useEffect(() => {
    fetchAssignment();
  }, [fetchAssignment]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setSubmitError("");
    setSubmitMessage("");

    if (!file) {
      setSelectedFile(null);
      setFileError("");
      return;
    }

    const validationMsg = validateSelectedFile(file);
    if (validationMsg) {
      setFileError(validationMsg);
      setSelectedFile(null);
      e.target.value = "";
      return;
    }

    setFileError("");
    setSelectedFile(file);
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitMessage("");

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const validationMsg = validateSelectedFile(selectedFile);
    if (validationMsg) {
      setFileError(validationMsg);
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("submissionFile", selectedFile);
      formData.append("remarks", remarks.trim());

      const res = await fetch(
        `${API_BASE_URL}/student/assignments/${encodeURIComponent(targetId)}/submit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected server response while uploading.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.submission) {
        throw new Error(data?.message || "Failed to submit assignment.");
      }

      setAssignment((prev) =>
        prev
          ? {
              ...prev,
              status: data.submission.status || "Submitted",
              submission: data.submission,
            }
          : prev
      );
      setSelectedFile(null);
      setFileError("");
      setRemarks("");
      const inputEl = document.getElementById(fileInputId);
      if (inputEl) inputEl.value = "";
      setSubmitMessage(
        data.message || "Assignment submitted successfully to course faculty."
      );
    } catch (err) {
      // Keep selectedFile and remarks intact on error
      setSubmitError(err.message || "Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="sasgd-page">
        <div className="sasgd-state" role="status" aria-live="polite">
          <div className="sasgd-spinner" aria-hidden="true" />
          <h2>Loading assignment</h2>
          <p>Retrieving instructions and your submission record...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="sasgd-page">
        <div className="sasgd-state">
          <FileText size={32} className="sasgd-state-icon--muted" />
          <h2>Assignment Not Found</h2>
          <p>The requested assignment does not exist or could not be found.</p>
          <Link to="/student/assignments" className="sasgd-btn sasgd-btn--primary">
            <ArrowLeft size={16} />
            Back to Assignments
          </Link>
        </div>
      </div>
    );
  }

  if (loadError || !assignment) {
    return (
      <div className="sasgd-page">
        <div className="sasgd-state sasgd-state--error" role="alert">
          <AlertCircle size={32} className="sasgd-state-icon--error" />
          <h2>Could not load assignment</h2>
          <p>{loadError || "Assignment data is unavailable."}</p>
          <div className="sasgd-state-actions">
            <Link to="/student/assignments" className="sasgd-btn sasgd-btn--secondary">
              <ArrowLeft size={16} />
              Back to Assignments
            </Link>
            <button
              type="button"
              className="sasgd-btn sasgd-btn--primary"
              onClick={fetchAssignment}
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const submissionRecord = assignment.submission || null;
  const submissionStatus = assignment.status || "Pending";
  const isGraded =
    submissionStatus === "Graded" || submissionStatus === "Evaluated";
  const isPastDue = Boolean(assignment.isPastDue);
  const canSubmit = !isGraded && !isPastDue;

  return (
    <div className="sasgd-page">
      <Link to="/student/assignments" className="sasgd-back-btn">
        <ArrowLeft size={18} />
        Back to Assignments
      </Link>

      <header className="sasgd-header">
        <p className="sasgd-kicker">ASSIGNMENT DETAILS</p>
        <h1>{assignment.title}</h1>
        <p>
          {assignment.course}
          {assignment.courseCode ? ` (${assignment.courseCode})` : ""}
        </p>
      </header>

      <section className="sasgd-info-grid" aria-label="Assignment overview">
        <div className="sasgd-info-card">
          <User aria-hidden="true" />
          <h3>Faculty</h3>
          <p>{assignment.faculty}</p>
        </div>

        <div className="sasgd-info-card">
          <Award aria-hidden="true" />
          <h3>Maximum Marks</h3>
          <p>{assignment.marks}</p>
        </div>

        <div className="sasgd-info-card">
          <Calendar aria-hidden="true" />
          <h3>Due Date</h3>
          <p>{assignment.dueDate}</p>
        </div>

        <div className="sasgd-info-card">
          <FileText aria-hidden="true" />
          <h3>Submission Status</h3>
          <p
            className={
              submissionStatus === "Submitted" || isGraded
                ? "sasgd-status-ok"
                : isPastDue
                  ? "sasgd-status-bad"
                  : "sasgd-status-warn"
            }
          >
            {submissionStatus}
          </p>
        </div>
      </section>

      <section className="sasgd-section">
        <h2>
          <FileText size={20} aria-hidden="true" />
          Assignment Instructions &amp; Description
        </h2>
        <p>
          {assignment.description ||
            "No detailed written instructions were provided for this assignment."}
        </p>
      </section>

      <section className="sasgd-section">
        <h2>
          <Download size={20} aria-hidden="true" />
          Assignment Reference Material
        </h2>
        {assignment.hasPdf && assignment.pdfUrl ? (
          <div className="sasgd-actions">
            <a
              href={resolveMediaUrl(assignment.pdfUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="sasgd-btn sasgd-btn--secondary"
            >
              <Eye size={17} aria-hidden="true" />
              View Question PDF
            </a>

            <a
              href={resolveMediaUrl(assignment.pdfUrl)}
              download
              className="sasgd-btn sasgd-btn--secondary"
            >
              <Download size={17} aria-hidden="true" />
              Download PDF
            </a>
          </div>
        ) : (
          <p className="sasgd-muted-note">
            No reference PDF has been uploaded for this assignment.
          </p>
        )}
      </section>

      <section className="sasgd-section">
        <h2>
          <Upload size={20} aria-hidden="true" />
          Submit Assignment Online
        </h2>

        {submitMessage && (
          <div className="sasgd-alert sasgd-alert--success" role="status">
            <CheckCircle2 size={20} />
            <div>
              <strong>{submitMessage}</strong>
              {submissionRecord?.file && (
                <div>
                  Uploaded: <strong>{submissionRecord.file}</strong>
                </div>
              )}
            </div>
          </div>
        )}

        {isGraded && submissionRecord && (
          <div className="sasgd-alert sasgd-alert--info">
            <Award size={20} />
            <div>
              <strong>Faculty Evaluation Complete</strong>
              <div>
                Grade: <strong>{submissionRecord.grade}</strong>
                {submissionRecord.feedback
                  ? ` — Feedback: ${submissionRecord.feedback}`
                  : ""}
              </div>
            </div>
          </div>
        )}

        {!isGraded && isPastDue && (
          <div className="sasgd-alert sasgd-alert--error">
            <Lock size={20} />
            <div>
              <strong>Submission Deadline Passed</strong>
              <div>
                The deadline ({assignment.dueDate}) has closed. New submissions
                or resubmissions are locked.
              </div>
            </div>
          </div>
        )}

        {isGraded && (
          <div className="sasgd-alert sasgd-alert--warn">
            <Lock size={20} />
            <div>
              <strong>Resubmission Locked</strong>
              <div>
                This assignment has already been graded and cannot be
                resubmitted.
              </div>
            </div>
          </div>
        )}

        {submissionRecord?.file && (
          <div className="sasgd-current-sub">
            <span>Current Submitted File:</span>
            <strong>{submissionRecord.file}</strong>
            {submissionRecord.fileUrl && (
              <a
                href={resolveMediaUrl(submissionRecord.fileUrl)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open File
              </a>
            )}
          </div>
        )}

        {canSubmit && (
          <form onSubmit={handleSubmitAssignment} className="sasgd-form" noValidate>
            <div className="sasgd-field">
              <label htmlFor={fileInputId}>
                Attach Submission File (PDF, DOCX, ZIP, or RAR — max 10 MB)
              </label>
              <input
                id={fileInputId}
                type="file"
                accept=".pdf,.docx,.zip,.rar"
                onChange={handleFileChange}
                disabled={isSubmitting}
              />
              {selectedFile && (
                <small className="sasgd-file-meta">
                  Selected: <strong>{selectedFile.name}</strong> (
                  {(selectedFile.size / 1024).toFixed(1)} KB)
                </small>
              )}
              {fileError && (
                <p className="sasgd-field-error" role="alert">
                  {fileError}
                </p>
              )}
            </div>

            <div className="sasgd-field">
              <label htmlFor={remarksInputId}>
                Student Remarks / Code Repository Link (Optional)
              </label>
              <textarea
                id={remarksInputId}
                rows="3"
                placeholder="e.g. GitHub repository link or implementation notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            {submitError && (
              <div className="sasgd-alert sasgd-alert--error" role="alert">
                <AlertCircle size={18} />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              className="sasgd-btn sasgd-btn--primary"
              disabled={isSubmitting}
            >
              <Upload size={18} aria-hidden="true" />
              {isSubmitting
                ? "Uploading Submission..."
                : submissionStatus === "Submitted"
                  ? "Resubmit Assignment"
                  : "Submit Assignment"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default AssignmentDetails;
