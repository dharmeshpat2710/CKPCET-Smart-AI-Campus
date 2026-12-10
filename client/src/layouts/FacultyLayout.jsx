import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import facultyMenu from "../data/facultyMenu";

function getResolvedFacultyName() {
  try {
    const raw = localStorage.getItem("user");
    if (raw) {
      const storedUser = JSON.parse(raw);
      if (storedUser) {
        // Sanitize any stale or misassigned faculty names (e.g. "Prof. Harsh Jadav")
        if (
          storedUser.role === "faculty" ||
          storedUser.facultyId === "CKP2022" ||
          storedUser.faculty_id === "CKP2022" ||
          storedUser.email === "suhani.chauhan@ckpcet.ac.in" ||
          storedUser.secondaryEmail === "dharmeshpat2710@gmail.com" ||
          storedUser.name === "Prof. Harsh Jadav" ||
          storedUser.name === "Harsh Jadav" ||
          storedUser.name === "Prof. Suhani Chauhan"
        ) {
          if (!storedUser.name || storedUser.name === "Prof. Harsh Jadav" || storedUser.name === "Harsh Jadav" || storedUser.name === "Dr. Suhani Chauhan") {
            storedUser.name = "Prof. Suhani Chauhan";
            localStorage.setItem("user", JSON.stringify(storedUser));
          }
          return storedUser.name || "Prof. Suhani Chauhan";
        }
        if (storedUser.name) return storedUser.name;
      }
    }
    const profRaw = localStorage.getItem("faculty_profile");
    if (profRaw) {
      const p = JSON.parse(profRaw);
      if (p?.name && p.name !== "Prof. Harsh Jadav" && p.name !== "Harsh Jadav") {
        if (p.name === "Dr. Suhani Chauhan") {
          p.name = "Prof. Suhani Chauhan";
          localStorage.setItem("faculty_profile", JSON.stringify(p));
        }
        return p.name;
      }
    }
  } catch (e) {}
  return "Prof. Suhani Chauhan";
}

function FacultyLayout() {
  const [displayName, setDisplayName] = useState(getResolvedFacultyName);

  useEffect(() => {
    const updateName = () => {
      setDisplayName(getResolvedFacultyName());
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