import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/common/Sidebar";
import Navbar from "../components/common/Navbar";
import "./DashboardLayout.css";

function DashboardLayout({
  title,
  menu,
  userName,
  role = "student",
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setMobileSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setMobileSidebarOpen(false);
  };

  return (
    <div className={`dashboard-layout ${role}`}>
      <Sidebar
        title={title}
        menu={menu}
        isOpen={mobileSidebarOpen}
        onClose={closeSidebar}
      />

      {mobileSidebarOpen && (
        <div className="sidebar-backdrop" onClick={closeSidebar}></div>
      )}

      <div className="dashboard-main">
        <Navbar
          userName={userName}
          onToggleSidebar={toggleSidebar}
          role={role}
        />

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;