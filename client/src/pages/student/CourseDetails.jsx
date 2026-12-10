import "./CourseDetails.css";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  User,
  Clock,
} from "lucide-react";
import courses from "../../data/coursesData";
import { downloadNoticeFile } from "../../utils/downloadHelper";

function CourseDetails() {
  const { id, courseId } = useParams();
  const targetId = id || courseId;

  const course = courses.find(
    (c) => c.id === targetId || String(c.id).toLowerCase() === String(targetId).toLowerCase()
  ) || courses[0];

  if (!course) {
    return (
      <div className="course-details-page p-5 text-center">
        <h2>Course Not Found</h2>
        <Link to="/student/courses" className="btn btn-primary mt-3">
          Back to Courses
        </Link>
      </div>
    );
  }

  return (
    <div className="course-details-page">

      {/* Header */}

      <div className="course-header">

        <Link
          to="/student/courses"
          className="back-btn"
        >
          <ArrowLeft size={18} />
          Back to Courses
        </Link>

        <div className="course-title">

          <span className="course-code">
            {course.id}
          </span>

          <h1>{course.title}</h1>

          <p>
            {course.department} • {course.semester}
          </p>

        </div>

      </div>

      {/* Hero Card */}

      <div className="course-hero-card">

        <div className="hero-left">

          <div className="hero-icon">
            <BookOpen size={45} />
          </div>

          <div>

            <h2>{course.title}</h2>

            <p>{course.description}</p>

          </div>

        </div>

        <div className="hero-right">

          <div>

            <User size={18} />

            <span>{course.teacher}</span>

          </div>

          <div>

            <GraduationCap size={18} />

            <span>{course.credits} Credits</span>

          </div>

          <div>

            <Clock size={18} />

            <span>{course.schedule}</span>

          </div>

        </div>

      </div>
      {/* Statistics */}

<section className="course-stats">

    <div className="course-stat-card">

        <h5>Attendance</h5>

        <h2>{course.attendance}</h2>

        <span>{course.present} Present • {course.absent} Absent</span>

    </div>

    <div className="course-stat-card">

        <h5>Course Progress</h5>

        <h2>{course.progress}%</h2>

        <span>Completed</span>

    </div>

    <div className="course-stat-card">

        <h5>Internal Marks</h5>

        <h2>{course.internal}</h2>

        <span>CIA-1 + CIA-2</span>

    </div>

    <div className="course-stat-card">

        <h5>Assignments</h5>

        <h2>{course.assignments}</h2>

        <span>{course.pendingAssignments} Pending</span>

    </div>

</section>
{/* Course Description */}

<section className="course-section">

    <div className="section-title">

        <h2>Course Description</h2>

    </div>

    <div className="course-content-card">

        <p>

            Advanced Database Management System focuses on database
            architecture, relational algebra, SQL programming,
            normalization, indexing, transaction processing,
            distributed databases, NoSQL concepts and database
            administration. The course combines theory with
            practical implementation using MySQL.

        </p>

    </div>

</section>
{/* ================= FACULTY INFORMATION ================= */}

<section className="course-section">

    <div className="section-title">

        <h2>Course Faculty</h2>

    </div>

    <div className="faculty-card">

        <div className="faculty-photo">

            👨‍🏫

        </div>

        <div className="faculty-info">

            <h3>{course.teacher}</h3>

            <p className="faculty-designation">

                Professor, Information Technology Department

            </p>

            <div className="faculty-grid">

                <div>

                    <span>Qualification</span>

                    <strong>{course.qualification}</strong>

                </div>

                <div>

                    <span>Experience</span>

                    <strong>{course.experience}</strong>

                </div>

                <div>

                    <span>Email</span>

                    <strong>{course.email}</strong>

                </div>

                <div>

                    <span>Cabin</span>

                    <strong>{course.cabin}</strong>

                </div>

            </div>

        </div>

    </div>

</section>
{/* ================= SYLLABUS ================= */}

<section className="course-section">

    <div className="section-title">
        <h2>Course Syllabus</h2>
    </div>

    <div className="syllabus-download-card">

        <div className="syllabus-left">

            <div className="pdf-icon">
                📄
            </div>

            <div>

                <h3>Official GTU Course Syllabus</h3>

                <p>
                    Download the latest syllabus for Advanced Database Management System.
                </p>

            </div>

        </div>

        <button
            type="button"
            className="download-syllabus-btn border-0"
            onClick={() => downloadNoticeFile(`${course.title} Official Syllabus (GTU Code: ${courseId})`, "GTU Course Syllabus", `Official Gujarat Technological University syllabus for ${course.title}. Theory + Practical laboratory guidelines, Bloom's level questions, recommended reference textbooks, and examination credit scheme (${course.credits} Credits).`)}
        >
            Download Syllabus PDF
        </button>

    </div>

</section>
{/* ================= INTERNAL MARKS ================= */}

<section className="course-section">

  <div className="section-title">
    <h2>Internal Assessment</h2>
  </div>

  <div className="marks-card">

    <div className="marks-row">
      <span>CIA - 1</span>
      <strong>18 / 20</strong>
      <div className="marks-bar">
        <div
          className="marks-fill"
          style={{ width: "90%" }}
        ></div>
      </div>
    </div>

    <div className="marks-row">
      <span>CIA - 2</span>
      <strong>19 / 20</strong>
      <div className="marks-bar">
        <div
          className="marks-fill"
          style={{ width: "95%" }}
        ></div>
      </div>
    </div>

    <div className="marks-row">
      <span>Practical</span>
      <strong>28 / 30</strong>
      <div className="marks-bar">
        <div
          className="marks-fill"
          style={{ width: "93%" }}
        ></div>
      </div>
    </div>

    <div className="marks-row">
      <span>Attendance Marks</span>
      <strong>5 / 5</strong>
      <div className="marks-bar">
        <div
          className="marks-fill"
          style={{ width: "100%" }}
        ></div>
      </div>
    </div>

    <div className="marks-total">

      <div>
        <h3>Total Internal Marks</h3>
        <p>{course.totalInternal}</p>
      </div>

      <div>
        <h3>Grade</h3>
        <p>{course.grade}</p>
      </div>

    </div>

  </div>

</section>

    </div>
  );
}

export default CourseDetails;