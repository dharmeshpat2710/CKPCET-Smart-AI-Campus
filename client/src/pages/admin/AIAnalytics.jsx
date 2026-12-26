import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Send,
  Download,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Users,
  GraduationCap,
  AlertTriangle,
  IndianRupee,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AIAnalytics.css";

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

function renderInlineBold(text, keyPrefix) {
  const parts = String(text ?? "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}-b-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function SafeFormattedReply({ text }) {
  const lines = String(text ?? "").split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = (keySeed) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keySeed}`} className="aaia-reply-list">
          {listItems.map((item, idx) => (
            <li key={`li-${keySeed}-${idx}`}>
              {renderInlineBold(item, `li-${keySeed}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      listItems.push(trimmed.slice(2).trim());
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="aaia-reply-p">
        {renderInlineBold(trimmed, `p-${idx}`)}
      </p>
    );
  });
  flushList("end");

  return <div className="aaia-reply-content">{blocks}</div>;
}

function formatInr(amount) {
  const num = Number(amount);
  return `₹${(Number.isFinite(num) ? num : 0).toLocaleString("en-IN")}`;
}

function AIAnalytics() {
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);

  const [activeTab, setActiveTab] = useState("metrics");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "Welcome Administrator. I receive anonymized institutional aggregates directly from the database (without student names or contact details) and can assist with circular drafts and risk reviews. Note: AI drafts require review before publishing.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/ai-analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success || !data.analytics) {
        throw new Error(data.message || "Unable to load institutional analytics.");
      }

      setAnalytics(data.analytics);
    } catch (err) {
      setError(err.message || "Failed to load database analytics.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    if (activeTab === "copilot") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, activeTab]);

  const handleSend = async (textToSend = null, { appendUser = true } = {}) => {
    const query = (typeof textToSend === "string" ? textToSend : input).trim();
    if (!query || isTyping) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const history = messages
      .slice(1)
      .slice(-10)
      .map((m) => ({
        role: m.sender === "ai" ? "model" : "user",
        text: m.text,
      }));

    if (appendUser) {
      const userMsg = {
        sender: "user",
        text: query,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, userMsg]);
      if (typeof textToSend !== "string") setInput("");
    }

    setChatError("");
    setLastFailedPrompt("");
    setIsTyping(true);

    try {
      const res = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: query,
          history,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success || !data.reply) {
        throw new Error(data?.message || "Failed to generate AI response.");
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: data.reply,
          timestamp:
            data.timestamp ||
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (err) {
      setLastFailedPrompt(query);
      setChatError(err.message || "Unable to connect to Gemini AI service.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopyReply = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadReport = () => {
    if (!analytics) return;
    const ov = analytics.overview || {};
    const depts = analytics.departmentBreakdown || [];
    const topics = analytics.inquiryTopics || [];

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>CKPCET Institutional Analytics Report</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 30px; color: #0f172a; line-height: 1.5; }
    h1 { color: #0b3c7a; margin: 0 0 6px; font-size: 20px; }
    h2 { color: #0f2b5c; margin: 22px 0 8px; font-size: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
    .meta { color: #475569; font-size: 12px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #eff6ff; color: #0b3c7a; }
  </style>
</head>
<body>
  <h1>C. K. Pithawala College of Engineering &amp; Technology — Institutional Analytics Report</h1>
  <div class="meta">Academic Session: ${escapeHtml(analytics.academicSession || "Current Term")} | Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))} | Source: Verified Campus Database Records Only</div>

  <h2>1. Campus Database Summary</h2>
  <table>
    <thead>
      <tr><th>Metric</th><th>Verified Value</th></tr>
    </thead>
    <tbody>
      <tr><td>Active Students</td><td>${escapeHtml(ov.activeStudents)} (of ${escapeHtml(ov.totalStudents)} total)</td></tr>
      <tr><td>Active Faculty</td><td>${escapeHtml(ov.totalFaculty)}</td></tr>
      <tr><td>Departments &amp; Courses</td><td>${escapeHtml(ov.totalDepartments)} departments · ${escapeHtml(ov.totalCourses)} courses</td></tr>
      <tr><td>Recorded Attendance Average</td><td>${escapeHtml(ov.attendanceAvgPct !== null ? `${ov.attendanceAvgPct}% (${ov.recordedLecturesCount} lecture records)` : "No data")}</td></tr>
      <tr><td>Students Below 75% Attendance</td><td>${escapeHtml(ov.below75AttendanceCount !== null ? ov.below75AttendanceCount : "No data")}</td></tr>
      <tr><td>Declared Exam Pass Rate / Avg CPI</td><td>${escapeHtml(ov.passRatePct !== null ? `${ov.passRatePct}% · Avg CPI ${ov.averageCpi}` : "No data")}</td></tr>
      <tr><td>Fee Collection Summary</td><td>${escapeHtml(ov.feeCollectionPct !== null ? `${ov.feeCollectionPct}% (${formatInr(ov.feeTotalCollected)} collected / ${formatInr(ov.feeTotalDue)} due)` : "No data")}</td></tr>
      <tr><td>Active Placement Drives / Registrations</td><td>${escapeHtml(ov.activePlacementDrivesCount)} drives · ${escapeHtml(ov.totalPlacementRegistrations)} registrations</td></tr>
    </tbody>
  </table>

  <h2>2. Department Breakdown</h2>
  <table>
    <thead>
      <tr><th>Department</th><th>Students</th><th>Faculty</th><th>Courses</th><th>Attendance</th><th>Below 75%</th><th>Avg CPI</th><th>Fee Due</th></tr>
    </thead>
    <tbody>
      ${
        depts.length > 0
          ? depts
              .map(
                (d) => `<tr>
        <td>${escapeHtml(d.department)}</td>
        <td>${escapeHtml(d.studentCount)}</td>
        <td>${escapeHtml(d.facultyCount)}</td>
        <td>${escapeHtml(d.courseCount)}</td>
        <td>${escapeHtml(d.attendancePct !== null ? `${d.attendancePct}%` : "No data")}</td>
        <td>${escapeHtml(d.below75Count !== null ? d.below75Count : "No data")}</td>
        <td>${escapeHtml(d.avgCpi !== null ? d.avgCpi : "No data")}</td>
        <td>${escapeHtml(formatInr(d.feePendingDue))}</td>
      </tr>`
              )
              .join("")
          : '<tr><td colspan="8">No department records found</td></tr>'
      }
    </tbody>
  </table>

  <h2>3. Inquiry Categories (Database Records)</h2>
  <table>
    <thead>
      <tr><th>Inquiry Subject</th><th>Count</th><th>Share %</th></tr>
    </thead>
    <tbody>
      ${
        topics.length > 0
          ? topics
              .map(
                (t) => `<tr>
        <td>${escapeHtml(t.topic)}</td>
        <td>${escapeHtml(t.count)}</td>
        <td>${escapeHtml(t.sharePct)}%</td>
      </tr>`
              )
              .join("")
          : '<tr><td colspan="3">No inquiry records found</td></tr>'
      }
    </tbody>
  </table>
</body>
</html>`;

    downloadBlob("CKPCET_Institutional_Analytics_Report.html", html);
  };

  const ov = analytics?.overview || {};
  const depts = analytics?.departmentBreakdown || [];
  const topics = analytics?.inquiryTopics || [];

  return (
    <div className="aaia-page">
      <div className="aaia-header">
        <div>
          <p className="aaia-kicker">INSTITUTIONAL ANALYTICS &amp; AI</p>
          <h1>Real-Data Analytics &amp; Executive Copilot</h1>
          <p className="aaia-subtitle">
            Metrics calculated strictly from verified database records with anonymized Gemini AI assistance
          </p>
        </div>
        <div className="aaia-header-actions">
          <button
            type="button"
            className="aaia-btn aaia-btn--outline"
            onClick={handleDownloadReport}
            disabled={loading || !analytics}
          >
            <Download size={16} />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      <div className="aaia-tabs" role="tablist">
        <button
          type="button"
          className={`aaia-tab ${activeTab === "metrics" ? "aaia-tab--active" : ""}`}
          onClick={() => setActiveTab("metrics")}
        >
          <BarChart3 size={16} />
          <span>Database Metrics</span>
        </button>
        <button
          type="button"
          className={`aaia-tab ${activeTab === "copilot" ? "aaia-tab--active" : ""}`}
          onClick={() => setActiveTab("copilot")}
        >
          <Bot size={16} />
          <span>Executive AI Copilot</span>
        </button>
      </div>

      {activeTab === "metrics" ? (
        loading ? (
          <div className="aaia-state">
            <div className="aaia-spinner" />
            <p>Aggregating live campus database records...</p>
          </div>
        ) : error ? (
          <div className="aaia-state aaia-state--error">
            <AlertCircle size={32} />
            <h2>Could not load analytics</h2>
            <p>{error}</p>
            <button type="button" className="aaia-btn aaia-btn--primary" onClick={fetchAnalytics}>
              <RefreshCw size={16} />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <>
            <div className="aaia-stats-grid">
              <div className="aaia-stat-card">
                <span className="aaia-stat-label">
                  <Users size={14} /> Active Students &amp; Faculty
                </span>
                <strong className="aaia-stat-value">
                  {ov.activeStudents} / {ov.totalFaculty}
                </strong>
                <span className="aaia-stat-sub">
                  {ov.totalDepartments} departments · {ov.totalCourses} courses
                </span>
              </div>

              <div className="aaia-stat-card">
                <span className="aaia-stat-label">
                  <AlertTriangle size={14} /> Recorded Attendance
                </span>
                <strong className="aaia-stat-value aaia-stat-value--blue">
                  {ov.attendanceAvgPct !== null ? `${ov.attendanceAvgPct}%` : "No data"}
                </strong>
                <span className="aaia-stat-sub">
                  {ov.below75AttendanceCount !== null
                    ? `${ov.below75AttendanceCount} student(s) below 75%`
                    : "No lecture records yet"}
                </span>
              </div>

              <div className="aaia-stat-card">
                <span className="aaia-stat-label">
                  <GraduationCap size={14} /> Declared Exam Results
                </span>
                <strong className="aaia-stat-value aaia-stat-value--green">
                  {ov.passRatePct !== null ? `${ov.passRatePct}% Pass` : "No data"}
                </strong>
                <span className="aaia-stat-sub">
                  {ov.averageCpi !== null
                    ? `Avg CPI: ${ov.averageCpi} (${ov.declaredResultsCount} declared)`
                    : "No declared results"}
                </span>
              </div>

              <div className="aaia-stat-card">
                <span className="aaia-stat-label">
                  <IndianRupee size={14} /> Fee Collection
                </span>
                <strong className="aaia-stat-value">
                  {ov.feeCollectionPct !== null ? `${ov.feeCollectionPct}%` : "No data"}
                </strong>
                <span className="aaia-stat-sub">
                  {formatInr(ov.feeTotalCollected)} collected · {formatInr(ov.feeTotalDue)} due
                </span>
              </div>
            </div>

            <div className="aaia-panels-grid">
              <div className="aaia-card">
                <h2>Department Breakdown (Verified Records)</h2>
                {depts.length === 0 ? (
                  <p className="aaia-empty-text">No department records found.</p>
                ) : (
                  <div className="aaia-table-wrap">
                    <table className="aaia-table">
                      <thead>
                        <tr>
                          <th>Department</th>
                          <th>Students</th>
                          <th>Faculty</th>
                          <th>Attendance</th>
                          <th>Below 75%</th>
                          <th>Avg CPI</th>
                          <th>Fee Due</th>
                        </tr>
                      </thead>
                      <tbody>
                        {depts.map((d) => (
                          <tr key={d.department}>
                            <td><strong>{d.department}</strong></td>
                            <td>{d.studentCount}</td>
                            <td>{d.facultyCount}</td>
                            <td>{d.attendancePct !== null ? `${d.attendancePct}%` : "No data"}</td>
                            <td>{d.below75Count !== null ? d.below75Count : "No data"}</td>
                            <td>{d.avgCpi !== null ? d.avgCpi : "No data"}</td>
                            <td>{formatInr(d.feePendingDue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="aaia-card">
                <h2>Campus Inquiries &amp; Operations</h2>
                {topics.length === 0 ? (
                  <p className="aaia-empty-text">No public inquiry records in database yet.</p>
                ) : (
                  <div className="aaia-topics-list">
                    {topics.map((t) => (
                      <div key={t.topic} className="aaia-topic-item">
                        <div className="aaia-topic-row">
                          <strong>{t.topic}</strong>
                          <span>{t.count} ({t.sharePct}%)</span>
                        </div>
                        <div className="aaia-topic-track">
                          <div className="aaia-topic-fill" style={{ width: `${t.sharePct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="aaia-ops-note">
                  Active Notices: <strong>{ov.noticesCount ?? 0}</strong> · Assignments:{" "}
                  <strong>{ov.assignmentsCount ?? 0}</strong> · Library Issued:{" "}
                  <strong>{ov.libraryIssuedCount ?? 0}</strong> · Active Placements:{" "}
                  <strong>{ov.activePlacementDrivesCount ?? 0}</strong>
                </div>
              </div>
            </div>
          </>
        )
      ) : (
        <div className="aaia-copilot-card">
          <div className="aaia-privacy-banner">
            Privacy &amp; Grounding Guard: The server supplies only aggregate institutional statistics
            to Gemini (zero student names, enrollment IDs, or contact info). Every AI draft must be
            reviewed before publishing.
          </div>

          <div className="aaia-prompts-row">
            <button
              type="button"
              className="aaia-prompt-chip"
              onClick={() =>
                handleSend(
                  "Draft an official campus notice reminding departments about maintaining 75% attendance. Leave missing dates clearly marked."
                )
              }
            >
              Draft Attendance Notice
            </button>
            <button
              type="button"
              className="aaia-prompt-chip"
              onClick={() =>
                handleSend(
                  "Summarize our current real attendance, exam result, and fee collection figures and list which metrics currently have no data."
                )
              }
            >
              Summarize Real Campus Metrics
            </button>
            <button
              type="button"
              className="aaia-prompt-chip"
              onClick={() =>
                handleSend("Draft a fee payment reminder circular for pending tuition accounts.")
              }
            >
              Draft Fee Circular
            </button>
          </div>

          <div className="aaia-chat-log">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`aaia-msg-row ${
                  msg.sender === "user" ? "aaia-msg-row--user" : "aaia-msg-row--ai"
                }`}
              >
                <div
                  className={`aaia-msg-bubble ${
                    msg.sender === "user" ? "aaia-msg-bubble--user" : "aaia-msg-bubble--ai"
                  }`}
                >
                  {msg.sender === "ai" && (
                    <div className="aaia-draft-bar">
                      <span className="aaia-draft-badge">Review before publishing</span>
                      <button
                        type="button"
                        className="aaia-copy-btn"
                        onClick={() => handleCopyReply(msg.text, idx)}
                        title="Copy reply"
                      >
                        {copiedIndex === idx ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}

                  {msg.sender === "ai" ? (
                    <SafeFormattedReply text={msg.text} />
                  ) : (
                    <div className="aaia-user-text">{msg.text}</div>
                  )}

                  <div className="aaia-msg-time">{msg.timestamp}</div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="aaia-msg-row aaia-msg-row--ai">
                <div className="aaia-msg-bubble aaia-msg-bubble--ai aaia-typing">
                  Analyzing anonymized database summary...
                </div>
              </div>
            )}

            {chatError && (
              <div className="aaia-chat-error" role="alert">
                <span>{chatError}</span>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    className="aaia-btn aaia-btn--outline"
                    onClick={() => handleSend(lastFailedPrompt, { appendUser: false })}
                    disabled={isTyping}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            className="aaia-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder="Ask Administrative AI about campus metrics or draft an official notice..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
            />
            <button
              type="submit"
              className="aaia-btn aaia-btn--primary"
              disabled={!input.trim() || isTyping}
            >
              <Send size={16} />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default AIAnalytics;
