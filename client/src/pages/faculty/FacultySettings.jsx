import "./FacultySettings.css";
import {
  User,
  Bell,
  Lock,
  Globe,
  LogOut,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  Calendar,
  Key,
  GraduationCap,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

function FacultySettings() {
  const navigate = useNavigate();

  useEffect(() => {
    document.body.classList.remove("dark-theme");
    localStorage.removeItem("theme");
  }, []);

  const [submissionAlerts, setSubmissionAlerts] = useState(true);
  const [examDutyAlerts, setExamDutyAlerts] = useState(true);
  const [departmentCirculars, setDepartmentCirculars] = useState(true);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [preferredSlot, setPreferredSlot] = useState("Morning Slots (09:00 AM – 01:00 PM)");
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const [passwordData, setPasswordData] = useState({
    current: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout from the Faculty Portal?");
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

    alert("Faculty portal password updated successfully!");
    setShowPasswordModal(false);
    setPasswordData({ current: "", newPassword: "", confirmPassword: "" });
  };

  return (
    <div className="faculty-settings">
      <div className="page-header">
        <p className="page-tag">FACULTY PORTAL</p>
        <h1>Faculty Account & System Settings</h1>
        <span>Manage your teaching preferences, notification channels, GTU credentials, and security.</span>
      </div>

      <div className="settings-grid">
        {/* FACULTY PROFILE */}
        <div className="setting-card">
          <div className="card-title">
            <User size={22} />
            <h2>Faculty Identity & Credentials</h2>
          </div>

          <div className="setting-item">
            <label>Faculty Full Name</label>
            <input type="text" value="Prof. Suhani Chauhan" readOnly />
          </div>

          <div className="setting-item">
            <label>Faculty ID & GTU Recognition</label>
            <input type="text" value="CKP2022 (GTU-FAC-2022-114)" readOnly />
          </div>

          <div className="setting-item">
            <label>Department & Designation</label>
            <input type="text" value="Information Technology — Assistant Professor" readOnly />
          </div>

          <div className="setting-item">
            <label>Official Registered Email</label>
            <input type="email" value="dharmeshpat2710@gmail.com" readOnly />
          </div>
        </div>

        {/* NOTIFICATION PREFERENCES */}
        <div className="setting-card">
          <div className="card-title">
            <Bell size={22} />
            <h2>Teaching Notification Channels</h2>
          </div>

          <div className="toggle-row">
            <div>
              <strong>Student Coursework Submissions</strong>
              <div className="text-muted small">Receive immediate email alerts on new assignment uploads</div>
            </div>
            <input
              type="checkbox"
              checked={submissionAlerts}
              onChange={() => setSubmissionAlerts(!submissionAlerts)}
            />
          </div>

          <hr className="my-2" />

          <div className="toggle-row">
            <div>
              <strong>GTU Marks Entry & Exam Deadlines</strong>
              <div className="text-muted small">Automated reminders for midsem and continuous evaluation locks</div>
            </div>
            <input
              type="checkbox"
              checked={examDutyAlerts}
              onChange={() => setExamDutyAlerts(!examDutyAlerts)}
            />
          </div>

          <hr className="my-2" />

          <div className="toggle-row">
            <div>
              <strong>IQAC & Department Circulars</strong>
              <div className="text-muted small">NBA accreditation meetings and administrative orders</div>
            </div>
            <input
              type="checkbox"
              checked={departmentCirculars}
              onChange={() => setDepartmentCirculars(!departmentCirculars)}
            />
          </div>
        </div>

        {/* TEACHING WORKLOAD & TIMETABLE PREFERENCES */}
        <div className="setting-card">
          <div className="card-title">
            <Calendar size={22} />
            <h2>Workload & Timetable Preferences</h2>
          </div>

          <div className="setting-item mb-3">
            <label>Preferred Lecture Slots</label>
            <select
              className="form-select"
              value={preferredSlot}
              onChange={(e) => setPreferredSlot(e.target.value)}
            >
              <option>Morning Slots (09:00 AM – 01:00 PM)</option>
              <option>Afternoon Slots (01:30 PM – 04:10 PM)</option>
              <option>Flexible / Balanced Distribution</option>
            </select>
          </div>

          <div className="setting-item">
            <label>Weekly Research & Consultation Day</label>
            <input type="text" value="Friday Afternoon (02:00 PM – 04:10 PM)" readOnly />
          </div>
        </div>

        {/* SECURITY & 2FA */}
        <div className="setting-card">
          <div className="card-title">
            <Lock size={22} />
            <h2>Security & Authentication</h2>
          </div>

          <div className="toggle-row mb-3">
            <div>
              <strong>Two-Factor OTP Verification (2FA)</strong>
              <div className="text-muted small">Send OTP to +91 98765 43210 on login</div>
            </div>
            <input
              type="checkbox"
              checked={twoFactorAuth}
              onChange={() => setTwoFactorAuth(!twoFactorAuth)}
            />
          </div>

          <button
            type="button"
            className="setting-btn"
            onClick={() => setShowPasswordModal(true)}
          >
            <ShieldCheck size={18} /> Change Portal Password
          </button>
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
              <strong className="small">Faculty Device: Chrome / Windows 11</strong>
            </div>
            <div className="text-muted small">IP: 103.24.89.12 (CKPCET Campus Network)</div>
            <div className="text-muted small">Role: Faculty & HOD (Information Technology)</div>
          </div>

          <button
            type="button"
            className="logout-btn border-0"
            onClick={handleLogout}
          >
            <LogOut size={18} /> Logout of Faculty Portal
          </button>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="password-modal-overlay">
          <div className="password-modal">
            <div className="password-modal-header">
              <h2>Change Faculty Password</h2>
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

export default FacultySettings;
