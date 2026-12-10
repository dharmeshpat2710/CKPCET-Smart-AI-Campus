import { Outlet } from "react-router-dom";

function StudentLayout() {
  return (
    <div className="student-layout">
      <StudentSidebar />

      <div className="student-main">
        <StudentNavbar />

        <main className="student-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}