import "./StudentNavbar.css";

import {
    FaBell,
    FaSearch,
    FaUserCircle
} from "react-icons/fa";

function StudentNavbar() {

    return (

        <header className="student-navbar">

            <div className="search-box">

                <FaSearch />

                <input
                    type="text"
                    placeholder="Search..."
                />

            </div>

            <div className="navbar-right">

                <FaBell className="nav-icon" />

                <div className="profile">

                    <FaUserCircle />

                    <span>Dharmesh Patel</span>

                </div>

            </div>

        </header>

    );
}

export default StudentNavbar;