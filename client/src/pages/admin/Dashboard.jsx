import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  GraduationCap,
  Building2,
  IndianRupee,
  TrendingUp,
  Bell,
  Briefcase,
  Download,
  PlusCircle,
  FileText,
  Mail,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./Dashboard.css";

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
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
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
      const res = await fetch(`${API_BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.stats) {
        throw new Error(data?.message || "Unable to load campus dashboard analytics.");
      }

      setStats(data.stats);
      setActivities(Array.isArray(data.activities) ? data.activities : []);
    } catch (err) {
      setError(err.message || "Failed to connect to campus database server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleDownloadReport = () => {
    if (!stats) return;
    const generatedAt = new Date().toLocaleString("en-IN");
    const attendanceLabel =
      stats.averageAttendancePct !== null
        ? `${stats.averageAttendancePct}% (${stats.attendanceRecordsCount} records)`
        : "No attendance records recorded";
    const cpiLabel =
      stats.averageCpi !== null
        ? `${Number(stats.averageCpi).toFixed(2)} (${stats.gradedResultsCount} records)`
        : "No marks/results recorded";

    const activitiesHtml = activities.length
      ? activities
          .map(
            (act) => `
          <tr>
            <td>${escapeHtml(act.category)}</td>
            <td>${escapeHtml(act.text)}</td>
            <td>${escapeHtml(
              act.timestamp ? new Date(act.timestamp).toLocaleString("en-IN") : "—"
            )}</td>
          </tr>`
          )
          .join("")
      : '<tr><td colspan="3">No recent database activity recorded.</td></tr>';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CKPCET Campus Administration Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; line-height: 1.5; }
    h1 { color: #0b3c7a; margin: 0 0 4px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0 24px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; font-size: 13px; }
    th { background: #0b3c7a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>C. K. Pithawala College of Engineering &amp; Technology, Surat</h1>
  <div class="meta">GTU Institute Code: 009 · Database-Verified Campus Report · Generated: ${escapeHtml(generatedAt)}</div>

  <h3>Recorded Campus Summary</h3>
  <table>
    <tbody>
      <tr><th>Total Students Enrolled</th><td>${escapeHtml(stats.totalStudents)} (${escapeHtml(stats.activeStudents)} Active, ${escapeHtml(stats.inactiveStudents)} Inactive)</td></tr>
      <tr><th>Teaching Faculty Staff</th><td>${escapeHtml(stats.totalFaculty)}</td></tr>
      <tr><th>Engineering Departments</th><td>${escapeHtml(stats.engineeringDepartments)} (${escapeHtml(stats.activeCourses)} Courses)</td></tr>
      <tr><th>Fee Revenue Collected</th><td>${escapeHtml(formatInr(stats.feeCollected))} collected out of ${escapeHtml(formatInr(stats.feeExpected))} (${escapeHtml(stats.feeCollectionPct)}%)</td></tr>
      <tr><th>Recorded Attendance Standing</th><td>${escapeHtml(attendanceLabel)}</td></tr>
      <tr><th>Recorded Average CPI</th><td>${escapeHtml(cpiLabel)}</td></tr>
      <tr><th>Central Library Catalog</th><td>${escapeHtml(stats.libraryTitlesCount)} Titles · ${escapeHtml(stats.libraryCopiesCount)} Total Copies</td></tr>
      <tr><th>Placement Drives</th><td>${escapeHtml(stats.placementDrivesCount)} Drives (${escapeHtml(stats.openPlacementsCount)} Open)</td></tr>
      <tr><th>Notices &amp; Assignments</th><td>${escapeHtml(stats.noticesCount)} Notices · ${escapeHtml(stats.assignmentsCount)} Assignments</td></tr>
      <tr><th>Public Inquiries</th><td>${escapeHtml(stats.totalInquiries)} Total (${escapeHtml(stats.unreadInquiries)} Unread)</td></tr>
    </tbody>
  </table>

  <h3>Recent Recorded Activity</h3>
  <table>
    <thead>
      <tr>
        <th>Module</th>
        <th>Recorded Event</th>
        <th>Timestamp</th>
      </tr>
    </thead>
    <tbody>${activitiesHtml}</tbody>
  </table>
</body>
</html>`;

    downloadBlob(
      `CKPCET_Campus_Report_${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
  };

  if (loading) {
    return (
      <div className="adash-page">
        <div className="adash-state" role="status">
          <div className="adash-spinner" aria-hidden="true" />
          <p>Loading verified campus metrics from database...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="adash-page">
        <div className="adash-state adash-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load admin dashboard</h2>
          <p>{error || "Dashboard metrics unavailable."}</p>
          <button
            type="button"
            className="adash-btn adash-btn--primary"
            onClick={fetchDashboard}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Students Enrolled",
      value: String(stats.totalStudents ?? 0),
      sub: `${stats.activeStudents ?? 0} Active · ${stats.inactiveStudents ?? 0} Inactive`,
      icon: <Users size={24} />,
      mod: "blue",
    },
    {
      title: "Teaching Faculty Staff",
      value: String(stats.totalFaculty ?? 0),
      sub: `${stats.activeCourses ?? 0} Active Courses`,
      icon: <GraduationCap size={24} />,
      mod: "green",
    },
    {
      title: "Engineering Departments",
      value: String(stats.engineeringDepartments ?? 0),
      sub: `${stats.noticesCount ?? 0} Circulars · ${stats.assignmentsCount ?? 0} Assignments`,
      icon: <Building2 size={24} />,
      mod: "amber",
    },
    {
      title: "Fee Revenue Collected",
      value: formatInr(stats.feeCollected),
      sub:
        stats.feeExpected > 0
          ? `${stats.feeCollectionPct}% of ${formatInr(stats.feeExpected)} (${stats.paidFeeAccounts} Paid)`
          : `${stats.paidFeeAccounts ?? 0} Paid Fee Accounts`,
      icon: <IndianRupee size={24} />,
      mod: "indigo",
    },
  ];

  return (
    <div className="adash-page">
      <header className="adash-header">
        <div>
          <p className="adash-kicker">Admin Portal · GTU Code 009</p>
          <h1>Central Campus Administration Dashboard</h1>
          <p className="adash-subtitle">
            Live aggregate metrics and activity compiled directly from campus relational and document databases.
          </p>
        </div>

        <button
          type="button"
          className="adash-btn adash-btn--outline"
          onClick={handleDownloadReport}
        >
          <Download size={16} />
          Download Report
        </button>
      </header>

      {/* TOP STAT CARDS */}
      <section className="adash-stats-grid" aria-label="Campus statistics">
        {statCards.map((item) => (
          <article className={`adash-stat-card adash-stat--${item.mod}`} key={item.title}>
            <div className="adash-stat-icon" aria-hidden="true">
              {item.icon}
            </div>
            <div>
              <strong className="adash-stat-value">{item.value}</strong>
              <p className="adash-stat-title">{item.title}</p>
              <span className="adash-stat-sub">{item.sub}</span>
            </div>
          </article>
        ))}
      </section>

      {/* ANALYTICS, ACTIVITY & QUICK ACTIONS */}
      <div className="adash-grid">
        {/* RECORDED KPIs */}
        <section className="adash-card" aria-labelledby="adash-kpi-title">
          <div className="adash-card-head">
            <TrendingUp size={20} aria-hidden="true" />
            <h2 id="adash-kpi-title">Recorded Academic &amp; Operations Summary</h2>
          </div>

          <div className="adash-kpi-list">
            <div className="adash-kpi-row">
              <span>Recorded Attendance Standing</span>
              <strong>
                {stats.averageAttendancePct !== null
                  ? `${stats.averageAttendancePct}% (${stats.attendanceRecordsCount} records)`
                  : "No attendance records yet"}
              </strong>
            </div>
            <div className="adash-kpi-row">
              <span>Recorded Average CPI</span>
              <strong>
                {stats.averageCpi !== null
                  ? `${Number(stats.averageCpi).toFixed(2)} (${stats.gradedResultsCount} records)`
                  : "No marks/results recorded yet"}
              </strong>
            </div>
            <div className="adash-kpi-row">
              <span>Fee Accounts Status</span>
              <strong>
                {stats.paidFeeAccounts ?? 0} Paid · {stats.pendingFeeAccounts ?? 0} Pending
              </strong>
            </div>
            <div className="adash-kpi-row">
              <span>Library Catalog Recorded</span>
              <strong>
                {stats.libraryTitlesCount ?? 0} Titles · {stats.libraryCopiesCount ?? 0} Copies
              </strong>
            </div>
            <div className="adash-kpi-row">
              <span>Placement Drives</span>
              <strong>
                {stats.placementDrivesCount ?? 0} Recorded ({stats.openPlacementsCount ?? 0} Open)
              </strong>
            </div>
            <div className="adash-kpi-row">
              <span>Public Inquiries Desk</span>
              <strong>
                {stats.totalInquiries ?? 0} Total ({stats.unreadInquiries ?? 0} Unread)
              </strong>
            </div>
          </div>
        </section>

        {/* RECENT ACTIVITY */}
        <section className="adash-card" aria-labelledby="adash-act-title">
          <div className="adash-card-head">
            <Bell size={20} aria-hidden="true" />
            <h2 id="adash-act-title">Recent Database Activity</h2>
          </div>

          {activities.length === 0 ? (
            <div className="adash-empty-inline">
              No recent database activity recorded yet.
            </div>
          ) : (
            <div className="adash-activity-list">
              {activities.map((item) => (
                <div className="adash-activity-item" key={item.id}>
                  <span className="adash-activity-cat">{item.category}</span>
                  <p>{item.text}</p>
                  {item.timestamp && (
                    <time dateTime={item.timestamp}>
                      {new Date(item.timestamp).toLocaleString("en-IN")}
                    </time>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* QUICK ACTIONS */}
        <section className="adash-card" aria-labelledby="adash-actn-title">
          <div className="adash-card-head">
            <Briefcase size={20} aria-hidden="true" />
            <h2 id="adash-actn-title">Administrative Actions</h2>
          </div>

          <div className="adash-actions-stack">
            <button
              type="button"
              className="adash-action-link"
              onClick={() => navigate("/admin/students")}
            >
              <span>Manage Student Directory</span>
              <PlusCircle size={16} />
            </button>

            <button
              type="button"
              className="adash-action-link"
              onClick={() => navigate("/admin/inquiries")}
            >
              <span>Review Campus Inquiries</span>
              <Mail size={16} />
            </button>

            <button
              type="button"
              className="adash-action-link"
              onClick={() => navigate("/admin/faculty")}
            >
              <span>Manage Teaching Faculty</span>
              <GraduationCap size={16} />
            </button>

            <button
              type="button"
              className="adash-action-link"
              onClick={() => navigate("/admin/notices")}
            >
              <span>Publish Institutional Circular</span>
              <FileText size={16} />
            </button>

            <button
              type="button"
              className="adash-btn adash-btn--primary adash-btn--full"
              onClick={handleDownloadReport}
            >
              <Download size={16} />
              Download Report
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
