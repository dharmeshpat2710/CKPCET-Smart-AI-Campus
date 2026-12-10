import "./Attendance.css";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  TrendingUp,
} from "lucide-react";

const subjects = [
  { name: "Advanced Database Management System", attended: 27, total: 30 },
  { name: "Web Application Development", attended: 25, total: 28 },
  { name: "Computer Graphics", attended: 22, total: 27 },
  { name: "Datascience", attended: 26, total: 29 },
  { name: "Algorithm Analysis and Design", attended: 19, total: 25 },
];

function Attendance() {
  let student = { attendance: "86.4%", semester: "Semester 5", department: "Information Technology" };
  try {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) student = { ...student, ...storedUser };
  } catch (e) {}

  const overallPercentage = parseInt(student.attendance) || 86;
  const overallTotal = 140;
  const overallAttended = Math.round((overallPercentage / 100) * overallTotal);

  return (
    <div className="attendance-page">
      <section className="attendance-header">
        <div>
          <p className="attendance-kicker">ACADEMIC RECORD</p>
          <h1>Attendance</h1>
          <p>Track your subject-wise attendance for {student.semester || "Semester 5"}.</p>
        </div>

        <div className="attendance-semester">
          <CalendarDays size={21} />
          {student.semester || "Semester 5"} · {student.department || "Information Technology"}
        </div>
      </section>

      <section className="attendance-summary-grid">
        <article className="attendance-main-card">
          <div className="attendance-main-icon">
            <ClipboardCheck size={28} />
          </div>

          <div>
            <p>Overall Attendance</p>
            <h2>{overallPercentage}%</h2>
            <span>
              {overallAttended} attended out of {overallTotal} total lectures
            </span>
          </div>

          <div className="attendance-progress-circle">
            <strong>{overallPercentage}%</strong>
          </div>
        </article>

        <article className="attendance-info-card success-card">
          <CheckCircle2 size={25} />
          <div>
            <p>Attendance Status</p>
            <h3>Good Standing</h3>
            <span>You are above the 75% requirement.</span>
          </div>
        </article>

        <article className="attendance-info-card warning-card">
          <AlertTriangle size={25} />
          <div>
            <p>Attention Needed</p>
            <h3>1 Subject</h3>
            <span>Monitor your Algorithm Analysis & Design attendance.</span>
          </div>
        </article>
      </section>

      <section className="attendance-table-card">
        <div className="attendance-table-header">
          <div>
            <p className="attendance-kicker">SUBJECT-WISE REPORT</p>
            <h2>Attendance Details</h2>
          </div>

          <div className="attendance-legend">
            <span className="legend-good">75% and above (GTU Safe)</span>
            <span className="legend-warning">Below 75% (Detention Risk)</span>
          </div>
        </div>

        <div className="attendance-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Total Lectures</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Attendance</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {subjects.map((subject) => {
                const absent = subject.total - subject.attended;
                const percentage = Math.round(
                  (subject.attended / subject.total) * 100
                );

                const isGood = percentage >= 75;

                return (
                  <tr key={subject.name}>
                    <td>
                      <strong>{subject.name}</strong>
                    </td>
                    <td>{subject.total}</td>
                    <td><span className="text-success fw-bold">{subject.attended}</span></td>
                    <td><span className="text-danger fw-bold">{absent}</span></td>
                    <td>
                      <div className="attendance-percentage">
                        <span>{percentage}%</span>
                        <div className="attendance-bar">
                          <div
                            className={isGood ? "bar-good" : "bar-warning"}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={
                          isGood
                            ? "attendance-status good-status"
                            : "attendance-status warning-status"
                        }
                      >
                        {isGood ? "Good Standing" : "Needs Attention"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="attendance-insight-card">
        <TrendingUp size={28} />

        <div>
          <h2>Attendance Insight</h2>
          <p>
            Your current attendance is strong. Attend at least 3 more Algorithm Analysis and Design lectures to bring that subject closer to
            80%.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Attendance;