import "./Courses.css";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Clock,
  User,
  GraduationCap,
  Calendar,
} from "lucide-react";
import courses from "../../data/coursesData";




function Courses() {
  return (
    <div className="courses-page">

      <div className="page-header">
        <h1>My Courses</h1>
        <p>Semester 5 - Information Technology</p>
      </div>

      <div className="course-grid">
        {courses.map((course) => (
          <div className="course-card" key={course.code}>

            <div className="course-top">
              <BookOpen size={32} />
              <span>{course.id}</span>
            </div>

            <h2>{course.title}</h2>

            <div className="course-info">

              <div>
                <User size={18} />
                <span>{course.teacher}</span>
              </div>

              <div>
                <GraduationCap size={18} />
                <span>{course.credits} Credits</span>
              </div>

              <div>
                <Calendar size={18} />
                <span>{course.schedule}</span>
              </div>

            </div>

            <div className="progress-section">

              <div className="progress-text">
                <span>Course Progress</span>
                <span>{course.progress}</span>
              </div>

              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: course.progress }}
                ></div>
              </div>

            </div>

           <Link
    to={`/student/courses/${course.id}`}
    className="course-view-btn"
>
    <Clock size={18} />
    View Details
</Link>

          </div>
        ))}
      </div>

    </div>
  );
}

export default Courses;