function Dashboard() {
  return (
    <>

      <div className="d-flex justify-content-between align-items-center mb-4">

        <div>
          <h2 className="fw-bold">Good Morning, Dharmesh 👋</h2>
          <p className="text-muted mb-0">
            Welcome back to CKPCET Smart AI Campus Portal
          </p>
        </div>

      </div>

      {/* Statistics Cards */}

      <div className="row g-4 mb-4">

        <div className="col-lg-3 col-md-6">

          <div className="card shadow-sm border-0 h-100">

            <div className="card-body">

              <h6 className="text-muted">Attendance</h6>

              <h2 className="text-primary">86%</h2>

              <small className="text-success">
                Excellent Attendance
              </small>

            </div>

          </div>

        </div>

        <div className="col-lg-3 col-md-6">

          <div className="card shadow-sm border-0 h-100">

            <div className="card-body">

              <h6 className="text-muted">Current Semester</h6>

              <h2 className="text-primary">Semester 5</h2>

              <small className="text-muted">
                GTU Curriculum
              </small>

            </div>

          </div>

        </div>

        <div className="col-lg-3 col-md-6">

          <div className="card shadow-sm border-0 h-100">

            <div className="card-body">

              <h6 className="text-muted">CGPA</h6>

              <h2 className="text-primary">8.21</h2>

              <small className="text-success">
                Above Average
              </small>

            </div>

          </div>

        </div>

        <div className="col-lg-3 col-md-6">

          <div className="card shadow-sm border-0 h-100">

            <div className="card-body">

              <h6 className="text-muted">Pending Fees</h6>

              <h2 className="text-success">₹0</h2>

              <small className="text-success">
                Paid Successfully
              </small>

            </div>

          </div>

        </div>

      </div>

      {/* Timetable & Notices */}

      <div className="row g-4 mb-4">

        <div className="col-lg-7">

          <div className="card shadow-sm border-0 h-100">

            <div className="card-body">

              <h5 className="mb-4">Today's Timetable</h5>

              <table className="table">

                <thead>

                  <tr>

                    <th>Time</th>

                    <th>Subject</th>

                    <th>Faculty</th>

                  </tr>

                </thead>

                <tbody>

                  <tr>

                    <td>09:00 AM</td>

                    <td>ADBMS</td>

                    <td>Prof. Patel</td>

                  </tr>

                  <tr>

                    <td>11:00 AM</td>

                    <td>Computer Graphics</td>

                    <td>Prof. Shah</td>

                  </tr>

                  <tr>

                    <td>02:00 PM</td>

                    <td>Python</td>

                    <td>Prof. Mehta</td>

                  </tr>

                </tbody>

              </table>

            </div>

          </div>

        </div>

        <div className="col-lg-5">

          <div className="card shadow-sm border-0 h-100">

            <div className="card-body">

              <h5 className="mb-4">Latest Notices</h5>

              <ul className="list-group">

                <li className="list-group-item">
                  Mid Semester Exam starts from 25 July.
                </li>

                <li className="list-group-item">
                  Submit Assignment before Friday.
                </li>

                <li className="list-group-item">
                  AI Workshop Registration Open.
                </li>

              </ul>

            </div>

          </div>

        </div>

      </div>

      {/* Assignments & Events */}

      <div className="row g-4">

        <div className="col-lg-6">

          <div className="card shadow-sm border-0">

            <div className="card-body">

              <h5 className="mb-4">Assignments Due</h5>

              <ul className="list-group">

                <li className="list-group-item">
                  ADBMS Mini Project
                </li>

                <li className="list-group-item">
                  Computer Graphics Practical
                </li>

                <li className="list-group-item">
                  Python Lab File
                </li>

              </ul>

            </div>

          </div>

        </div>

        <div className="col-lg-6">

          <div className="card shadow-sm border-0">

            <div className="card-body">

              <h5 className="mb-4">Upcoming Events</h5>

              <ul className="list-group">

                <li className="list-group-item">
                  Hackathon 2026
                </li>

                <li className="list-group-item">
                  Technical Workshop
                </li>

                <li className="list-group-item">
                  Annual Sports Week
                </li>

              </ul>

            </div>

          </div>

        </div>

      </div>

    </>
  );
}

export default Dashboard;