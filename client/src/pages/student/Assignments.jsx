import { useState, useEffect } from "react";
import "./Assignments.css";
import {
  ClipboardList,
  CalendarDays,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Award,
} from "lucide-react";
import { Link } from "react-router-dom";
import initialAssignments from "../../data/assignmentsData";

function Assignments() {
  const [assignmentsList, setAssignmentsList] = useState(initialAssignments);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let enrollment = "240090116038";
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      if (storedUser?.enrollment) enrollment = storedUser.enrollment;
    } catch (e) {}

    const token = localStorage.getItem("authToken");
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (enrollment) headers["x-user-enrollment"] = enrollment;

    fetch(`http://localhost:5000/api/student/assignments?enrollment=${enrollment}`, { headers })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.assignments) && data.assignments.length > 0) {
          // Merge with fallback data so descriptions/pdfs are always complete
          const merged = data.assignments.map((item) => {
            const fallback = initialAssignments.find(
              (f) => String(f.id) === String(item.id) || String(f.id) === String(item.assignmentId)
            );
            return {
              ...fallback,
              ...item,
              id: item.assignmentId || item.id,
              course: item.course || item.subject || fallback?.course || "Advanced DBMS",
              courseCode: item.courseCode || fallback?.courseCode || "3150710",
              title: item.title || fallback?.title,
              dueDate: item.dueDate || fallback?.dueDate || "10 Aug 2026",
              marks: item.marks || fallback?.marks || "30",
              status: item.status || fallback?.status || "Pending",
            };
          });
          setAssignmentsList(merged);
        }
      })
      .catch((err) => console.warn("Using offline assignments fallback:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="assignments-page">
      <div className="page-header">
        <h1>Assignments</h1>
        <p>Track all your semester assignments, problem sets, and submission evaluations in one place.</p>
      </div>

      <div className="assignment-grid">
        {assignmentsList.map((assignment) => (
          <div className="assignment-card" key={assignment.id}>
            <div className="assignment-top">
              <ClipboardList size={28} />
              <span title={assignment.course}>
                {assignment.courseCode || assignment.course}
              </span>
            </div>

            <h2>{assignment.title}</h2>

            <div className="assignment-info">
              <div>
                <CalendarDays size={18} aria-hidden="true" />
                <span>
                  <strong>Deadline:</strong> {assignment.dueDate}
                </span>
              </div>

              <div>
                <Clock3 size={18} aria-hidden="true" />
                <span>
                  <strong>Marks:</strong> {assignment.marks} {String(assignment.marks).includes("pts") || String(assignment.marks).includes("Marks") ? "" : "pts"}
                </span>
              </div>
            </div>

            <div className="assignment-status">
              {assignment.status === "Submitted" && (
                <span className="submitted">
                  <CheckCircle2 size={18} />
                  Submitted
                </span>
              )}

              {assignment.status === "Pending" && (
                <span className="pending">
                  <AlertTriangle size={18} />
                  Pending
                </span>
              )}

              {assignment.status === "In Progress" && (
                <span className="progress">
                  <Clock3 size={18} />
                  In Progress
                </span>
              )}

              {(assignment.status === "Evaluated" || assignment.status === "Graded") && (
                <span className="submitted">
                  <Award size={18} />
                  {assignment.submission?.grade ? `Graded: ${assignment.submission.grade}` : "Graded"}
                </span>
              )}
            </div>

            <Link
              to={`/student/assignments/${assignment.id}`}
              className="assignment-btn"
            >
              View Assignment
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Assignments;