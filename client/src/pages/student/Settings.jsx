import "./Settings.css";
import {
  User,
  Bell,
  Lock,
  Globe,
  LogOut,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  Key,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import users from "../../data/users";

function Settings() {
  const navigate = useNavigate();

  // Retrieve dynamic student data from localStorage with fallback to users list
  const getStudentData = () => {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch (e) {}

    if (user) {
      const matched = users.find(
        (u) =>
          (u.enrollment && u.enrollment === user.enrollment) ||
          (u.email && u.email.toLowerCase() === user.email?.toLowerCase())
      );
      return {
        name: user.name || matched?.name || "Student",
        enrollment: user.enrollment || matched?.enrollment || "240090116038",
        department: user.department || matched?.department || "Information Technology",
        semester: user.semester || matched?.semester || "Semester 5",
        division: user.division || matched?.division || "A",
        email: user.email || matched?.email || "student@ckpcet.ac.in",
      };
    }

    return {
      name: "Dharmesh Patel",
      enrollment: "240090116038",
      department: "Information Technology",
      semester: "Semester 5",
      division: "A",
      email: "dharmeshpat2710@gmail.com",
    };
  };

  const [student, setStudent] = useState(getStudentData);

  // Ensure body doesn't retain dark-theme if it was previously set
  useEffect(() => {
    document.body.classList.remove("dark-theme");
    localStorage.removeItem("theme");
    setStudent(getStudentData());
  }, []);

  const [examAlerts, setExamAlerts] = useState(true);
  const [assignmentAlerts, setAssignmentAlerts] = useState(true);
  const [feeAlerts, setFeeAlerts] = useState(true);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const [passwordData, setPasswordData] = useState({
    current: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout from the Student Portal?");
    if (!confirmLogout) return;

    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    navigate("/login");
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordData.current) {
      alert("Please enter your current password.");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      alert("New password must be at least 8 characters long.");
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }

    alert(`Password updated successfully for GTU Enrollment ${student.enrollment}!`);
    setShowPasswordModal(false);
    setPasswordData({ current: "", newPassword: "", confirmPassword: "" });
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <p className="page-tag">STUDENT PORTAL</p>
        <h1>Account & System Settings</h1>
        <p>Manage your academic profile, notification channels, and security settings.</p>
      </div>

      <div className="settings-grid">
        {/* STUDENT ACADEMIC PROFILE */}
        <div className="setting-card">
          <div className="card-title">
            <User size={22} />
            <h2>Student Academic Profile</h2>
          </div>

          <div className="setting-item">
            <label>Student Full Name</label>
            <input type="text" value={student.name} readOnly />
          </div>

          <div className="setting-item">
            <label>GTU Enrollment Number</label>
            <input type="text" value={student.enrollment} readOnly />
          </div>

          <div className="setting-item">
            <label>Department & Semester</label>
            <input
              type="text"
              value={`${student.department} — ${student.semester} (Div ${student.division})`}
              readOnly
            />
          </div>

          <div className="setting-item">
            <label>Registered College Email</label>
            <input type="email" value={student.email} readOnly />
          </div>
        </div>

        {/* NOTIFICATION PREFERENCES */}
        <div className="setting-card">
          <div className="card-title">
            <Bell size={22} />
            <h2>Notification Channels</h2>
          </div>

          <div className="toggle-row">
            <div>
              <strong>GTU Examination & Circulars</strong>
              <div className="text-muted small">Receive immediate hall ticket & exam schedule alerts</div>
            </div>
            <input
              type="checkbox"
              checked={examAlerts}
              onChange={() => setExamAlerts(!examAlerts)}
            />
          </div>

          <hr className="my-2" />

          <div className="toggle-row">
            <div>
              <strong>Assignment & Lab Deadlines</strong>
              <div className="text-muted small">48-hour automated reminders before submission due dates</div>
            </div>
            <input
              type="checkbox"
              checked={assignmentAlerts}
              onChange={() => setAssignmentAlerts(!assignmentAlerts)}
            />
          </div>

          <hr className="my-2" />

          <div className="toggle-row">
            <div>
              <strong>Fee Payment & MYSY Scholarship</strong>
              <div className="text-muted small">Semester fee due alerts and renewal notifications</div>
            </div>
            <input
              type="checkbox"
              checked={feeAlerts}
              onChange={() => setFeeAlerts(!feeAlerts)}
            />
          </div>
        </div>

        {/* SECURITY & AUTHENTICATION */}
        <div className="setting-card">
          <div className="card-title">
            <Lock size={22} />
            <h2>Security & 2FA</h2>
          </div>

          <div className="toggle-row mb-3">
            <div>
              <strong>Two-Factor OTP Verification (2FA)</strong>
              <div className="text-muted small">Send 6-digit OTP to +91 78628 24298 on login</div>
            </div>
            <input
              type="checkbox"
              checked={twoFactorAuth}
              onChange={() => setTwoFactorAuth(!twoFactorAuth)}
            />
          </div>

          <div className="d-flex flex-column gap-2 mt-4">
            <button
              type="button"
              className="setting-btn"
              onClick={() => setShowPasswordModal(true)}
            >
              <ShieldCheck size={18} /> Change Portal Password
            </button>
          </div>
        </div>

        {/* ACTIVE SESSION & LOGOUT */}
        <div className="setting-card action-card">
          <div className="card-title">
            <Smartphone size={22} />
            <h2>Active Session</h2>
          </div>

          <div className="p-3 bg-light rounded-3 mb-3 border">
            <div className="d-flex align-items-center gap-2 mb-1">
              <CheckCircle2 size={16} className="text-success" />
              <strong className="small">Current Device: Chrome / Windows 11</strong>
            </div>
            <div className="text-muted small">IP: 103.24.89.12 (Surat, Gujarat)</div>
            <div className="text-muted small">Session: Active GTU Student Token</div>
          </div>

          <button
            type="button"
            className="logout-btn border-0"
            onClick={handleLogout}
          >
            <LogOut size={18} /> Logout of Student Portal
          </button>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="password-modal-overlay">
          <div className="password-modal">
            <div className="password-modal-header">
              <h2>Change Portal Password</h2>
              <button
                className="close-btn"
                onClick={() => setShowPasswordModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="password-form">
              <div>
                <label>Current Password</label>
                <input
                  type="password"
                  placeholder="Enter current password"
                  value={passwordData.current}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      current: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div>
                <label>New Password (Min 8 Characters)</label>
                <input
                  type="password"
                  placeholder="Enter new strong password"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div>
                <label>Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Re-enter new password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirmPassword: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="password-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowPasswordModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="update-btn">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Settings;
