import { useState, useEffect, useCallback, useRef, useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Bell,
  Lock,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Settings.css";

function Settings() {
  const navigate = useNavigate();
  const pwdDialogRef = useRef(null);
  const pwdModalTitleId = useId();
  const currentPwdId = useId();
  const newPwdId = useId();
  const confirmPwdId = useId();
  const examToggleId = useId();
  const assignmentToggleId = useId();
  const feeToggleId = useId();

  const [student, setStudent] = useState(null);
  const [preferences, setPreferences] = useState({
    examAlerts: true,
    assignmentAlerts: true,
    feeAlerts: true,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");
  const [prefError, setPrefError] = useState("");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [pwdError, setPwdError] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchSettings = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/settings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || "Failed to load account settings.");
      }

      setStudent(data.profile);
      setPreferences({
        examAlerts: Boolean(data.preferences?.examAlerts),
        assignmentAlerts: Boolean(data.preferences?.assignmentAlerts),
        feeAlerts: Boolean(data.preferences?.feeAlerts),
      });
    } catch (err) {
      setLoadError(err.message || "Unable to connect to campus server.");
      setStudent(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    document.body.classList.remove("dark-theme");
    localStorage.removeItem("theme");
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    const dialog = pwdDialogRef.current;
    if (!dialog) return;
    if (showPasswordModal && !dialog.open) {
      dialog.showModal();
    } else if (!showPasswordModal && dialog.open) {
      dialog.close();
    }
  }, [showPasswordModal]);

  const handleTogglePreference = async (key) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const previous = { ...preferences };
    const nextPrefs = { ...preferences, [key]: !preferences[key] };
    setPreferences(nextPrefs);
    setSavingPrefs(true);
    setPrefError("");
    setStatusBanner("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextPrefs),
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not save notification preferences.");
      }

      setPreferences(data.preferences);
      setStatusBanner("Notification preferences saved.");
      setTimeout(() => setStatusBanner(""), 3500);
    } catch (err) {
      // Revert toggle on failure
      setPreferences(previous);
      setPrefError(err.message || "Failed to save notification preference.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwdError("");

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    if (!passwordData.currentPassword) {
      setPwdError("Please enter your current password.");
      return;
    }
    if (
      passwordData.newPassword.length < 8 ||
      !/[A-Za-z]/.test(passwordData.newPassword) ||
      !/\d/.test(passwordData.newPassword)
    ) {
      setPwdError(
        "New password must be at least 8 characters and include at least one letter and one number."
      );
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPwdError("New password and confirm password do not match.");
      return;
    }

    setChangingPassword(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      if (res.status === 401) {
        setShowPasswordModal(false);
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not update password.");
      }

      setShowPasswordModal(false);
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setStatusBanner(data.message || "Password updated successfully.");
      setTimeout(() => setStatusBanner(""), 4500);
    } catch (err) {
      setPwdError(err.message || "Failed to update password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="sp-page sset-page">
        <div className="sp-state" role="status" aria-live="polite">
          <div className="sp-spinner" aria-hidden="true" />
          <h2>Loading settings</h2>
          <p>Fetching your verified account details and preferences...</p>
        </div>
      </div>
    );
  }

  if (loadError || !student) {
    return (
      <div className="sp-page sset-page">
        <div className="sp-state sp-state--error" role="alert">
          <AlertCircle size={32} className="sp-state-icon--error" />
          <h2>Could not load settings</h2>
          <p>{loadError || "Settings data is currently unavailable."}</p>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            onClick={fetchSettings}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-page sset-page">
      <header className="sp-header">
        <div>
          <p className="sp-kicker">STUDENT PORTAL</p>
          <h1>Account &amp; System Settings</h1>
          <p className="sp-subtitle">
            Manage your notification preferences and account security.
          </p>
        </div>
      </header>

      {statusBanner && (
        <div className="sp-alert sp-alert--success" role="status">
          <CheckCircle2 size={20} />
          <span>{statusBanner}</span>
        </div>
      )}

      {prefError && (
        <div className="sp-alert sp-alert--error" role="alert">
          <AlertCircle size={20} />
          <span>{prefError}</span>
        </div>
      )}

      <div className="sset-grid">
        {/* Student Academic Summary */}
        <section className="sp-card sset-card">
          <div className="sset-card-title">
            <User size={21} aria-hidden="true" />
            <h2>Student Account Summary</h2>
          </div>

          <div className="sset-field">
            <span>Full Name</span>
            <strong>{student.name}</strong>
          </div>

          <div className="sset-field">
            <span>GTU Enrollment Number</span>
            <strong>{student.enrollment}</strong>
          </div>

          <div className="sset-field">
            <span>Department &amp; Semester</span>
            <strong>
              {student.department} — {student.semester} (Div {student.division})
            </strong>
          </div>

          <div className="sset-field">
            <span>Registered Email</span>
            <strong>{student.email}</strong>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="sp-card sset-card">
          <div className="sset-card-title">
            <Bell size={21} aria-hidden="true" />
            <h2>Notification Preferences</h2>
          </div>

          <div className="sset-toggle-row">
            <label htmlFor={examToggleId}>
              <strong>GTU Examination &amp; Circulars</strong>
              <span>Hall ticket, timetable, and exam schedule alerts</span>
            </label>
            <input
              id={examToggleId}
              type="checkbox"
              checked={preferences.examAlerts}
              disabled={savingPrefs}
              onChange={() => handleTogglePreference("examAlerts")}
            />
          </div>

          <div className="sset-toggle-row">
            <label htmlFor={assignmentToggleId}>
              <strong>Assignment &amp; Lab Deadlines</strong>
              <span>Reminders for upcoming coursework submissions</span>
            </label>
            <input
              id={assignmentToggleId}
              type="checkbox"
              checked={preferences.assignmentAlerts}
              disabled={savingPrefs}
              onChange={() => handleTogglePreference("assignmentAlerts")}
            />
          </div>

          <div className="sset-toggle-row">
            <label htmlFor={feeToggleId}>
              <strong>Fee Payment &amp; Scholarship Alerts</strong>
              <span>Semester fee due reminders and scholarship updates</span>
            </label>
            <input
              id={feeToggleId}
              type="checkbox"
              checked={preferences.feeAlerts}
              disabled={savingPrefs}
              onChange={() => handleTogglePreference("feeAlerts")}
            />
          </div>
        </section>

        {/* Password & Session */}
        <section className="sp-card sset-card">
          <div className="sset-card-title">
            <Lock size={21} aria-hidden="true" />
            <h2>Security &amp; Session</h2>
          </div>

          <p className="sset-sec-note">
            Keep your portal account protected with a strong password containing
            letters and numbers.
          </p>

          <div className="sset-actions-col">
            <button
              type="button"
              className="sp-btn sp-btn--primary"
              onClick={() => {
                setPwdError("");
                setPasswordData({
                  currentPassword: "",
                  newPassword: "",
                  confirmPassword: "",
                });
                setShowPasswordModal(true);
              }}
            >
              <ShieldCheck size={18} />
              Change Portal Password
            </button>

            <button
              type="button"
              className="sp-btn sset-logout-btn"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              Logout of Student Portal
            </button>
          </div>
        </section>
      </div>

      {/* Change Password Modal (<dialog>) */}
      <dialog
        ref={pwdDialogRef}
        className="sset-dialog"
        aria-labelledby={pwdModalTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!changingPassword) setShowPasswordModal(false);
        }}
      >
        <div className="sset-dialog-inner">
          <div className="sset-dialog-header">
            <h1 id={pwdModalTitleId}>Change Portal Password</h1>
            <button
              type="button"
              className="sset-close-btn"
              aria-label="Close password modal"
              onClick={() => !changingPassword && setShowPasswordModal(false)}
              disabled={changingPassword}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handlePasswordSubmit} className="sset-pwd-form" noValidate>
            <div className="sset-form-field">
              <label htmlFor={currentPwdId}>Current Password</label>
              <input
                id={currentPwdId}
                type="password"
                placeholder="Enter current password"
                value={passwordData.currentPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    currentPassword: e.target.value,
                  })
                }
                disabled={changingPassword}
                required
                autoFocus
              />
            </div>

            <div className="sset-form-field">
              <label htmlFor={newPwdId}>
                New Password (8+ chars, letter &amp; number)
              </label>
              <input
                id={newPwdId}
                type="password"
                placeholder="Enter new strong password"
                value={passwordData.newPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    newPassword: e.target.value,
                  })
                }
                disabled={changingPassword}
                required
              />
            </div>

            <div className="sset-form-field">
              <label htmlFor={confirmPwdId}>Confirm New Password</label>
              <input
                id={confirmPwdId}
                type="password"
                placeholder="Re-enter new password"
                value={passwordData.confirmPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    confirmPassword: e.target.value,
                  })
                }
                disabled={changingPassword}
                required
              />
            </div>

            {pwdError && (
              <div className="sp-alert sp-alert--error" role="alert">
                <AlertCircle size={18} />
                <span>{pwdError}</span>
              </div>
            )}

            <div className="sset-dialog-footer">
              <button
                type="button"
                className="sp-btn sp-btn--ghost"
                onClick={() => setShowPasswordModal(false)}
                disabled={changingPassword}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sp-btn sp-btn--primary"
                disabled={changingPassword}
              >
                {changingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  );
}

export default Settings;
