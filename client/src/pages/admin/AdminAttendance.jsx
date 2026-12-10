import { useState, useEffect } from "react";
import "./AdminAttendance.css";
import {
  CalendarCheck,
  Search,
  Download,
  AlertTriangle,
  CheckCircle2,
  Users,
} from "lucide-react";
import { downloadBlob } from "../../utils/downloadHelper";

const initialAttendance = [
  {
    roll: "240090116038",
    name: "Dharmesh Patel",
    department: "Information Technology",
    semester: 5,
    attendance: 86,
    status: "Safe",
  },
];

function AdminAttendance() {
  const [attendanceList, setAttendanceList] = useState(initialAttendance);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [riskFilter, setRiskFilter] = useState("All");

  useEffect(() => {
    fetch("http://localhost:5000/api/admin/students")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.students)) {
          const mapped = data.students.map((s) => {
            const att = Math.round(s.cumulative_attendance || 85);
            return {
              roll: s.enrollment,
              name: s.name,
              department: s.department_name || "Information Technology",
              semester: s.semester || 5,
              attendance: att,
              status: att >= 75 ? "Safe" : att >= 70 ? "Warning" : "At Risk",
            };
          });
          setAttendanceList(mapped);
        }
      })
      .catch((err) => console.warn("Using fallback attendance:", err));
  }, []);

  const filteredAttendance = attendanceList.filter((s) => {
    const matchesDept = deptFilter === "All" || s.department === deptFilter;
    const matchesRisk = riskFilter === "All" || s.status === riskFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(q) ||
      s.roll.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q);

    return matchesDept && matchesRisk && matchesSearch;
  });

  const handleExport = () => {
    const html = `<!DOCTYPE html><html><head><title>GTU Attendance Compliance Report</title><style>body{font-family:sans-serif;padding:30px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #ccc;padding:8px;text-align:center;}th{background:#0f3460;color:#fff;}</style></head><body><h2>C.K. Pithawala College of Engineering & Technology</h2><p>Campus Attendance Compliance Report (GTU 75% Rule Compliance)</p><table><thead><tr><th>Enrollment</th><th>Student Name</th><th>Department</th><th>Semester</th><th>Attendance %</th><th>Status</th></tr></thead><tbody>${filteredAttendance.map(s => `<tr><td>${s.roll}</td><td>${s.name}</td><td>${s.department}</td><td>${s.semester}</td><td>${s.attendance}%</td><td>${s.status}</td></tr>`).join('')}</tbody></table></body></html>`;
    downloadBlob(`GTU_Attendance_Report_${new Date().toISOString().slice(0, 10)}.html`, html);
  };

  return (
    <div className="attendance-page">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Campus-Wide Attendance Intelligence</h1>
          <span>Monitor university 75% attendance compliance, detention risks, and departmental trends.</span>
        </div>

        <button
          type="button"
          className="download-btn border-0"
          onClick={handleExport}
        >
          <Download size={18} />
          Export GTU Report PDF
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <CalendarCheck size={30} />
          <h2>87.4%</h2>
          <span>Campus Average</span>
        </div>

        <div className="stat-card green">
          <h2>1,420</h2>
          <span>GTU Safe (≥ 75%)</span>
        </div>

        <div className="stat-card orange">
          <h2>38</h2>
          <span>Detention Risk (&lt; 75%)</span>
        </div>

        <div className="stat-card purple">
          <h2>1,458</h2>
          <span>Active Students</span>
        </div>
      </div>

      <div className="filter-row d-flex flex-column flex-md-row gap-3 bg-white p-3 rounded-4 shadow-sm border mb-4">
        <select
          className="form-select form-select-sm"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        >
          <option value="All">All Departments</option>
          <option value="Information Technology">Information Technology</option>
          <option value="Computer Engineering">Computer Engineering</option>
          <option value="Mechanical Engineering">Mechanical Engineering</option>
          <option value="Electrical Engineering">Electrical Engineering</option>
        </select>

        <select
          className="form-select form-select-sm"
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
        >
          <option value="All">All Compliance Status</option>
          <option value="Safe">Safe (≥ 75%)</option>
          <option value="Warning">Warning (70% - 75%)</option>
          <option value="At Risk">At Risk (&lt; 70%)</option>
        </select>

        <div className="search-box m-0 flex-1">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search student by name, enrollment, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Enrollment No.</th>
              <th>Student Name</th>
              <th>Department</th>
              <th>Semester</th>
              <th>Attendance Rate</th>
              <th>GTU 75% Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredAttendance.map((student) => (
              <tr key={student.roll}>
                <td><code>{student.roll}</code></td>
                <td><strong>{student.name}</strong></td>
                <td>{student.department}</td>
                <td>Semester {student.semester}</td>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <div className="progress flex-1" style={{ height: "6px", width: "90px" }}>
                      <div
                        className={`progress-bar ${
                          student.attendance >= 75 ? "bg-success" : "bg-danger"
                        }`}
                        style={{ width: `${student.attendance}%` }}
                      />
                    </div>
                    <strong>{student.attendance}%</strong>
                  </div>
                </td>
                <td>
                  <span
                    className={`badge ${
                      student.status === "Safe"
                        ? "bg-success"
                        : student.status === "Warning"
                        ? "bg-warning text-dark"
                        : "bg-danger"
                    }`}
                  >
                    {student.status === "Safe"
                      ? "Good Standing"
                      : student.status === "Warning"
                      ? "Attention Required"
                      : "Detention Risk"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminAttendance;
