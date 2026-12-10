import "./StudentSidebar.css";
import { NavLink} from "react-router-dom";

import {
    FaHome,
    FaUserGraduate,
    FaClipboardCheck,
    FaBook,
    FaTasks,
    FaChartLine,
    FaCalendarAlt,
    FaMoneyBillWave,
    FaBookOpen,
    FaBullhorn,
    FaRobot,
    FaCog,
    FaSignOutAlt
} from "react-icons/fa";

const menuItems = [
  { title: "Dashboard", path: "/student", icon: <FaHome /> },
  { title: "My Profile", path: "/student/profile", icon: <FaUserGraduate /> },
  { title: "Attendance", path: "/student/attendance", icon: <FaClipboardCheck /> },
  { title: "Courses", path: "/student/courses", icon: <FaBook /> },
  { title: "Assignments", path: "/student/assignments", icon: <FaTasks /> },
  { title: "Results", path: "/student/results", icon: <FaChartLine /> },
  { title: "Timetable", path: "/student/timetable", icon: <FaCalendarAlt /> },
  { title: "Fees", path: "/student/fees", icon: <FaMoneyBillWave /> },
  { title: "Library", path: "/student/library", icon: <FaBookOpen /> },
  { title: "Notices", path: "/student/notices", icon: <FaBullhorn /> },
  { title: "AI Assistant", path: "/student/ai", icon: <FaRobot /> },
  { title: "Settings", path: "/student/settings", icon: <FaCog /> },
];

function StudentSidebar() {
    
    return (
        <aside className="student-sidebar">

            <div className="sidebar-logo">

                🎓 CKPCET

            </div>

            <ul>

                {menuItems.map((item) => (

    <NavLink
        key={item.title}
        to={item.path}
        className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
        }
    >

                        <span>{item.icon}</span>

                        <span>{item.title}</span>

                    </NavLink>

                ))}

            </ul>
     

        </aside>
    );
}

export default StudentSidebar;