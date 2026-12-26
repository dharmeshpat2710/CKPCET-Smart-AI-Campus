import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import facultyMenu from "../data/facultyMenu";

function getAuthenticatedFacultyName() {
  try {
    const raw = localStorage.getItem("user");
    if (raw) {
      const storedUser = JSON.parse(raw);
      if (storedUser?.name) return storedUser.name;
    }
  } catch {
    // ignore storage parse error
  }
  return "Faculty";
}

function FacultyLayout() {
  const [displayName, setDisplayName] = useState(getAuthenticatedFacultyName);

  useEffect(() => {
    const updateName = () => {
      setDisplayName(getAuthenticatedFacultyName());
    };

    window.addEventListener("storage", updateName);
    window.addEventListener("faculty_profile_updated", updateName);
    return () => {
      window.removeEventListener("storage", updateName);
      window.removeEventListener("faculty_profile_updated", updateName);
    };
  }, []);

  return (
    <DashboardLayout
      title="CKPCET"
      userName={displayName}
      menu={facultyMenu}
      role="faculty"
    />
  );
}

export default FacultyLayout;
