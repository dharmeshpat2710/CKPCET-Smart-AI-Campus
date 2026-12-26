import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Download,
  UserCheck,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminAttendance.css";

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

function AdminAttendance() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    recordedCount: 0,
    noDataCount: 0,
    safeCount: 0,
    warningCount: 0,
    atRiskCount: 0,
    campusAveragePct: null,
  });

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAttendance = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/attendance`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch attendance records.");
      }

      setRecords(Array.isArray(data.records) ? data.records : []);
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.message || "Failed to connect to attendance API.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const filteredRecords = records.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.enrollment.toLowerCase().includes(q);
    const matchesDept = deptFilter === "All" || item.department === deptFilter;
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleDownloadReport = () => {
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>CKPCET Campus Attendance Compliance Report</title>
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
  <h1>CKPCET Campus Attendance Compliance Report</h1>
  <div class="meta">Generated on ${escapeHtml(new Date().toLocaleString("en-IN"))} | Students Listed: ${escapeHtml(filteredRecords.length)} | Thresholds: Safe &ge;75%, Warning 70–74%, At Risk &lt;70%</div>
  <table>
    <thead>
      <tr>
        <th>Enrollment</th>
        <th>Student Name</th>
        <th>Department</th>
        <th>Semester</th>
        <th>Lectures Attended</th>
        <th>Attendance %</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${filteredRecords
        .map(
          (r) => `
      <tr>
        <td>${escapeHtml(r.enrollment)}</td>
        <td>${escapeHtml(r.name)}</td>
        <td>${escapeHtml(r.department)}</td>
        <td>Sem ${escapeHtml(r.semester)}</td>
        <td>${escapeHtml(r.hasData ? `${r.attendedLectures} / ${r.heldLectures}` : "0 / 0")}</td>
        <td>${escapeHtml(r.hasData ? `${r.attendance}%` : "No data")}</td>
        <td>${escapeHtml(r.status)}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>
</body>
</html>`;
    downloadBlob(
      `CKPCET_Attendance_Report_${new Date().toISOString().slice(0, 10)}.html`,
      htmlContent
    );
  };

  const statusBadgeClass = (status) => {
    if (status === "Safe") return "aatt-badge--safe";
    if (status === "Warning") return "aatt-badge--warning";
    if (status === "At Risk") return "aatt-badge--risk";
    return "aatt-badge--nodata";
  };

  const barFillClass = (status) => {
    if (status === "Safe") return "aatt-bar--safe";
    if (status === "Warning") return "aatt-bar--warning";
    return "aatt-bar--risk";
  };

  return (
    <div className="aatt-page">
      <div className="aatt-header">
        <div>
          <p className="aatt-kicker">ATTENDANCE MONITORING</p>
          <h1>Campus Attendance Analytics</h1>
          <p className="aatt-subtitle">
            Live attendance aggregated from recorded lectures (Safe ≥ 75%, Warning 70–74%, At Risk &lt; 70%)
          </p>
        </div>
        <div className="aatt-header-actions">
          <button
            type="button"
            className="aatt-btn aatt-btn--primary"
            onClick={handleDownloadReport}
            disabled={loading || filteredRecords.length === 0}
          >
            <Download size={16} />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      <div className="aatt-stats-grid">
        <div className="aatt-stat-card">
          <span className="aatt-stat-label">Campus Avg Attendance</span>
          <strong className="aatt-stat-value">
            {summary.campusAveragePct !== null ? `${summary.campusAveragePct}%` : "No data"}
          </strong>
          <span className="aatt-stat-sub">
            {summary.recordedCount} of {summary.totalStudents} students with lectures
          </span>
        </div>
        <div className="aatt-stat-card">
          <span className="aatt-stat-label">Safe (≥ 75%)</span>
          <strong className="aatt-stat-value aatt-stat-value--green">{summary.safeCount}</strong>
          <span className="aatt-stat-sub">Meets minimum threshold</span>
        </div>
        <div className="aatt-stat-card">
          <span className="aatt-stat-label">Warning (70% to &lt; 75%)</span>
          <strong className="aatt-stat-value aatt-stat-value--amber">{summary.warningCount}</strong>
          <span className="aatt-stat-sub">Needs attendance follow-up</span>
        </div>
        <div className="aatt-stat-card">
          <span className="aatt-stat-label">At Risk (&lt; 70%)</span>
          <strong className="aatt-stat-value aatt-stat-value--red">{summary.atRiskCount}</strong>
          <span className="aatt-stat-sub">{summary.noDataCount} with no lectures yet</span>
        </div>
      </div>

      <div className="aatt-toolbar">
        <div className="aatt-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search by student name or enrollment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="aatt-filters">
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Classifications</option>
            <option value="Safe">Safe (≥ 75%)</option>
            <option value="Warning">Warning (70–74%)</option>
            <option value="At Risk">At Risk (&lt; 70%)</option>
            <option value="No data">No data</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="aatt-state">
          <div className="aatt-spinner" />
          <p>Loading student attendance metrics...</p>
        </div>
      ) : error ? (
        <div className="aatt-state aatt-state--error">
          <AlertCircle size={32} />
          <h2>Could not load attendance data</h2>
          <p>{error}</p>
          <button type="button" className="aatt-btn aatt-btn--primary" onClick={fetchAttendance}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="aatt-state">
          <UserCheck size={34} className="aatt-muted-icon" />
          <h2>No attendance records match</h2>
          <p>Try clearing your department or classification filters.</p>
        </div>
      ) : (
        <div className="aatt-table-card">
          <div className="aatt-table-wrap">
            <table className="aatt-table">
              <thead>
                <tr>
                  <th>Student &amp; Enrollment</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Lectures Attended</th>
                  <th>Attendance %</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((item) => (
                  <tr key={item.enrollment}>
                    <td>
                      <div className="aatt-student-name">{item.name}</div>
                      <div className="aatt-student-enr">{item.enrollment}</div>
                    </td>
                    <td>{item.department}</td>
                    <td>Sem {item.semester}</td>
                    <td>
                      {item.hasData
                        ? `${item.attendedLectures} / ${item.heldLectures}`
                        : "0 / 0 lectures"}
                    </td>
                    <td>
                      {item.hasData ? (
                        <div className="aatt-meter-wrap">
                          <div className="aatt-meter-track">
                            <div
                              className={`aatt-meter-fill ${barFillClass(item.status)}`}
                              style={{ width: `${Math.min(Math.max(item.attendance, 0), 100)}%` }}
                            />
                          </div>
                          <strong>{item.attendance}%</strong>
                        </div>
                      ) : (
                        <span className="aatt-nodata-label">No data</span>
                      )}
                    </td>
                    <td>
                      <span className={`aatt-badge ${statusBadgeClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminAttendance;
