import "./Dashboard.css";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  GraduationCap,
  Sparkles,
  Trophy,
} from "lucide-react";

const timetable = [
  { time: "09:00 AM", subject: "Advanced Database Management System", room: "Room 301" },
  { time: "11:00 AM", subject: "Web Application Development", room: "Lab 2" },
  { time: "02:00 PM", subject: "Computer Graphics", room: "Room 204" },
];

const notices = [
  "Mid-semester examination schedule has been published.",
  "Submit the ADBMS mini project before Friday.",
  "Registration is open for the AI workshop.",
];

const assignments = [
  { subject: "ADBMS", task: "Mini Project Documentation", due: "2 days left" },
  { subject: "WAD", task: "React Website Assignment", due: "4 days left" },
  { subject: "Computer Graphics", task: "Practical File Submission", due: "6 days left" },
];
const upcomingEvents = [
  {
    title: "AI Workshop",
    date: "15 Aug",
    color: "blue",
  },
  {
    title: "Mid Semester Exam",
    date: "20 Aug",
    color: "red",
  },
  {
    title: "Hackathon",
    date: "30 Aug",
    color: "green",
  },
  {
    title: "Sports Day",
    date: "05 Sep",
    color: "orange",
  },
];
const today = new Date();

const formattedDate = today.toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const hour = today.getHours();

let greeting = "Good Evening";

if (hour < 12) {
  greeting = "Good Morning";
} else if (hour < 17) {
  greeting = "Good Afternoon";
}

function Dashboard() {
  let student = {
    name: "Dharmesh Patel",
    enrollment: "240090116038",
    department: "Information Technology",
    semester: "Semester 5",
    division: "A",
    cpi: "8.21",
    attendance: "86.4%",
  };

  try {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) {
      student = {
        ...student,
        ...storedUser,
      };
    }
  } catch (e) {}

  const attendancePercent = parseInt(student.attendance) || 86;

  return (
    <div className="student-dashboard">
      <section className="student-welcome">
        <div>
          <p className="student-page-kicker">Student Portal · GTU Affiliated</p>
          <h1>{greeting}, {student.name}</h1>
          <div className="student-meta-row">
            <span className="student-meta-item">
              <span className="meta-label">Enrollment:</span>
              <span className="meta-value">{student.enrollment}</span>
            </span>
            <span className="meta-dot">·</span>
            <span className="student-meta-item">
              <span className="meta-label">Department:</span>
              <span className="meta-value">{student.department}</span>
            </span>
            <span className="meta-dot">·</span>
            <span className="student-meta-badge">
              {student.semester}, Div {student.division || "A"}
            </span>
          </div>
        </div>

        <div className="student-date-card">
          <CalendarDays size={22} />
          <span>{formattedDate}</span>
        </div>
      </section>

    <section className="student-stats-grid">

  {/* Attendance */}

  <article className="student-stat-card stat-blue">
    <div className="student-stat-icon">
      <ClipboardCheck size={24} />
    </div>

    <div>
      <p>Attendance</p>
      <h2>{student.attendance || "86%"}</h2>
      <span className="stat-positive">Good Standing</span>

     <div className="attendance-progress">
    <div
        className="attendance-progress-fill"
        style={{ width: `${attendancePercent}%` }}
    ></div>
</div>
    </div>
  </article>

  {/* Current CPI */}

  <article className="student-stat-card stat-orange">
    <div className="student-stat-icon">
      <Trophy size={24} />
    </div>

    <div>
      <p>Current CPI</p>
      <h2>{student.cpi || "8.21"}</h2>
      <span className="stat-positive">
        Above Average
      </span>
    </div>
  </article>

  {/* Semester */}

  <article className="student-stat-card stat-purple">
    <div className="student-stat-icon">
      <GraduationCap size={24} />
    </div>

    <div>
      <p>Current Semester</p>
      <h2>{student.semester || "Semester 5"}</h2>
      <span>{student.department || "Information Technology"}</span>
    </div>
  </article>

  {/* Fees */}

  <article className="student-stat-card stat-green">
    <div className="student-stat-icon">
      <CheckCircle2 size={24} />
    </div>

    <div>
      <p>Fee Status</p>
      <h2>Paid</h2>
      <span>No Pending Fees</span>
    </div>
  </article>

</section>

      {/* ================= Academic Progress ================= */}

<section className="student-progress-section">

  <div className="student-progress-card">

    <div className="student-panel-header">

      <div>

        <p className="student-panel-kicker">
          PERFORMANCE
        </p>

        <h2>Academic Progress</h2>

      </div>

    </div>

    <div className="progress-item">

      <span>Attendance</span>

      <strong>86%</strong>

    </div>

    <div className="progress-bar">

      <div
        className="progress-fill blue"
        style={{ width: "86%" }}
      ></div>

    </div>

    <div className="progress-item">

      <span>Current CPI</span>

      <strong>8.21</strong>

    </div>

    <div className="progress-bar">

      <div
        className="progress-fill green"
        style={{ width: "82%" }}
      ></div>

    </div>

    <div className="progress-item">

      <span>Credits Completed</span>

      <strong>18 / 22</strong>

    </div>

    <div className="progress-bar">

      <div
        className="progress-fill orange"
        style={{ width: "82%" }}
      ></div>

    </div>

    <div className="progress-item">

      <span>Assignments Submitted</span>

      <strong>14 / 16</strong>

    </div>

    <div className="progress-bar">

      <div
        className="progress-fill purple"
        style={{ width: "88%" }}
      ></div>

    </div>

  </div>

  <div className="student-events-card">

    <div className="student-panel-header">

      <div>

        <p className="student-panel-kicker">
          CALENDAR
        </p>

        <h2>Upcoming Events</h2>

      </div>

    </div>

    {upcomingEvents.map((event) => (

      <div
        className="event-row"
        key={event.title}
      >

        <div className={`event-dot ${event.color}`}></div>

        <div className="event-info">
          <h3>{event.title}</h3>
        </div>

        <span>{event.date}</span>

      </div>

    ))}

  </div>

</section>

      <section className="student-dashboard-grid">
        <article className="student-panel timetable-panel">
          <div className="student-panel-header">
            <div>
              <p className="student-panel-kicker">ACADEMICS</p>
              <h2>Today’s Timetable</h2>
            </div>

            <Link to="/student/timetable">
              View Full <ArrowRight size={17} />
            </Link>
          </div>

          <div className="student-timetable-list">
            {timetable.map((classItem) => (
              <div className="student-timetable-row" key={classItem.time}>
                <div className="time-badge">
                  <Clock3 size={17} />
                  {classItem.time}
                </div>

                <div>
                  <h3>{classItem.subject}</h3>
                  <p>{classItem.room}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="student-panel notices-panel">
          <div className="student-panel-header">
            <div>
              <p className="student-panel-kicker">UPDATES</p>
              <h2>Latest Notices</h2>
            </div>

            <Link to="/student/notices">
              View All <ArrowRight size={17} />
            </Link>
          </div>

          <div className="student-notice-list">
            {notices.map((notice) => (
              <div className="student-notice-item" key={notice}>
                <Bell size={18} />
                <p>{notice}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="student-dashboard-grid bottom-grid">
        <article className="student-panel assignments-panel">
          <div className="student-panel-header">
            <div>
              <p className="student-panel-kicker">TASKS</p>
              <h2>Assignments Due</h2>
            </div>

            <Link to="/student/assignments">
              Open Assignments <ArrowRight size={17} />
            </Link>
          </div>

          <div className="student-assignment-list">
            {assignments.map((assignment) => (
              <div className="student-assignment-item" key={assignment.task}>
                <div className="assignment-icon">
                  <FileText size={19} />
                </div>

                <div className="assignment-content">
                  <span>{assignment.subject}</span>
                  <h3>{assignment.task}</h3>
                </div>

                <strong>{assignment.due}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="student-ai-card">
          <div className="student-ai-icon">
            <Sparkles size={27} />
          </div>

          <p className="student-page-kicker">AI Campus Assistant</p>

          <h2>Need help with your studies?</h2>

          <p>
            Ask about attendance, timetable, notices, assignments, study
            planning, and placement preparation.
          </p>

          <Link to="/student/ai">
            Open AI Assistant <ArrowRight size={17} />
          </Link>
        </article>
      </section>
    </div>
  );
}

export default Dashboard;