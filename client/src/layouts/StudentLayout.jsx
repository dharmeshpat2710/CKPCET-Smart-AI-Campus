import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import studentMenu from "../data/studentMenu";
import "../pages/student/studentShared.css";

function getResolvedStudentName() {
  try {
    const raw = localStorage.getItem("user");
    if (raw) {
      const storedUser = JSON.parse(raw);
      if (storedUser) {
        if (storedUser.enrollment === "240090116038") {
          if (!storedUser.name || storedUser.name === "Nidhi Parekh") {
            storedUser.name = "Dharmesh Patel";
            localStorage.setItem("user", JSON.stringify(storedUser));
          }
          return storedUser.name;
        }
        if (storedUser.enrollment === "240090116028") {
          if (!storedUser.name || storedUser.name === "Shubh Parekh") {
            storedUser.name = "Mokshil Jadav";
            localStorage.setItem("user", JSON.stringify(storedUser));
          }
          return storedUser.name;
        }
        if (storedUser.enrollment === "240090116007" || storedUser.enrollment === "240090116017") {
          if (!storedUser.name || storedUser.name === "Aniket Doshi" || storedUser.name === "Rohan Doshi") {
            storedUser.name = "Fenil Jariwala";
            localStorage.setItem("user", JSON.stringify(storedUser));
          }
          return storedUser.name;
        }
        if (storedUser.name) return storedUser.name;
      }
    }
  } catch (e) {}
  return "Dharmesh Patel";
}

function StudentLayout() {
  const [displayName, setDisplayName] = useState(getResolvedStudentName);

  useEffect(() => {
    const updateName = () => {
      setDisplayName(getResolvedStudentName());
    };

    window.addEventListener("storage", updateName);
    window.addEventListener("student_profile_updated", updateName);
    return () => {
      window.removeEventListener("storage", updateName);
      window.removeEventListener("student_profile_updated", updateName);
    };
  }, []);

  return (
    <DashboardLayout
      title="CKPCET"
      userName={displayName}
      menu={studentMenu}
      role="student"
    />
  );
}

export default StudentLayout;