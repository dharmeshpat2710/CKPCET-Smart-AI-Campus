import React, { useState, useEffect, useCallback, useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Bell,
  Lock,
  LogOut,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Save,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./FacultySettings.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function FacultySettings() {
  const navigate = useNavigate();

  const currentPwdId = useId();
  const newPwdId = useId();
  const confirmPwdId = useId();
  const slotSelectId = useId();
  const consultId = useId();
  const subToggleId = useId();
  const examToggleId = useId();
  const circToggleId = useId();

  const [profile, setProfile] = useState(null);
  const [allowedSlots, setAllowedSlots] = useState([]);
  const [preferences, setPreferences] = useState({
    submissionAlerts: true,
    examDutyAlerts: true,
    departmentCirculars: true,
    preferredSlot: "",
    consultationHours: "",
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");
  const [prefError, setPrefError] = useState("");

  // Password modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdError, setPwdError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const fetchSettings = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }
    const role = storedUser?.role || localStorage.getItem("userRole");
    if (!token || (role && role !== "faculty")) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(`${API_BASE_URL}/faculty/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || "Failed to load faculty settings.");
      }

      setProfile(data.profile);
      setAllowedSlots(
        Array.isArray(data.allowedSlots) ? data.allowedSlots : []
      );
      setPreferences({
        submissionAlerts: Boolean(data.preferences?.submissionAlerts),
        examDutyAlerts: Boolean(data.preferences?.examDutyAlerts),
        departmentCirculars: Boolean(data.preferences?.departmentCirculars),
        preferredSlot: data.preferences?.preferredSlot || "",
        consultationHours: data.preferences?.consultationHours || "",
      });
    } catch (err) {
      setLoadError(err.message || "Unable to connect to campus server.");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    document.body.classList.remove("dark-theme");
    localStorage.removeItem("theme");
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && showPasswordModal && !changingPassword) {
        setShowPasswordModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showPasswordModal, changingPassword]);

  const persistPreferences = async (nextPrefs, rollbackPrefs = null, customMessage = null) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setSavingPrefs(true);
    setPrefError("");
    setStatusBanner("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextPrefs),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not save preferences.");
      }

      setPreferences({
        submissionAlerts: Boolean(data.preferences?.submissionAlerts),
        examDutyAlerts: Boolean(data.preferences?.examDutyAlerts),
        departmentCirculars: Boolean(data.preferences?.departmentCirculars),
        preferredSlot: data.preferences?.preferredSlot || "",
        consultationHours: data.preferences?.consultationHours || "",
      });
      setStatusBanner(
        customMessage || data.message || "Faculty preferences saved."
      );
    } catch (err) {
      if (rollbackPrefs) {
        setPreferences(rollbackPrefs);
      }
      setPrefError(err.message || "Failed to save settings.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleToggleAlert = (key) => {
    if (savingPrefs) return;
    const previous = { ...preferences };
    const nextPrefs = { ...preferences, [key]: !preferences[key] };
    setPreferences(nextPrefs);
    persistPreferences(nextPrefs, previous, "Notification preferences saved.");
  };

  const handleSaveWorkloadPreferences = (e) => {
    e.preventDefault();
    if (savingPrefs) return;
    persistPreferences(
      preferences,
      null,
      "Timetable and notification preferences saved."
    );
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (changingPassword) return;
    setPwdError("");

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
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
      const res = await fetch(`${API_BASE_URL}/faculty/change-password`, {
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
        clearSessionAndRedirect(navigate);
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
      setStatusBanner(data.message || "Faculty portal password updated.");
    } catch (err) {
      setPwdError(err.message || "Failed to update password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    if (!window.confirm("Are you sure you want to logout from the Faculty Portal?")) {
      return;
    }
    clearSessionAndRedirect(navigate);
  };

  if (loading) {
    return (
      <div className="fset-page">
        <div className="fset-state" role="status">
          <div className="fset-spinner" aria-hidden="true" />
          <p>Loading your account settings...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="fset-page">
        <div className="fset-state fset-state--error" role="alert">
          <AlertCircle size={32} />
          <h2>Unable to load faculty settings</h2>
          <p>{loadError}</p>
          <button
            type="button"
            className="fset-btn fset-btn--primary"
            onClick={fetchSettings}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fset-page">
      <header className="fset-header">
        <p className="fset-kicker">Faculty Portal</p>
        <h1>Faculty Account &amp; Preferences</h1>
        <p className="fset-subtitle">
          Review your verified academic identity, manage notifications and lecture slot preferences, and secure your portal password.
        </p>
      </header>

      {statusBanner && (
        <div className="fset-banner fset-banner--success" role="status">
          <CheckCircle2 size={17} />
          <span>{statusBanner}</span>
          <button
            type="button"
            className="fset-banner-close"
            onClick={() => setStatusBanner("")}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {prefError && (
        <div className="fset-banner fset-banner--error" role="alert">
          <AlertCircle size={17} />
          <span>{prefError}</span>
          <button
            type="button"
            className="fset-banner-close"
            onClick={() => setPrefError("")}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="fset-grid">
        {/* FACULTY IDENTITY */}
        <section className="fset-card" aria-labelledby="fset-id-title">
          <div className="fset-card-title">
            <User size={20} aria-hidden="true" />
            <h2 id="fset-id-title">Faculty Identity &amp; Credentials</h2>
          </div>

          <div className="fset-item">
            <label>Faculty Full Name</label>
            <input type="text" value={profile?.name || "—"} readOnly />
          </div>

          <div className="fset-item">
            <label>Faculty ID &amp; GTU Recognition</label>
            <input
              type="text"
              value={
                profile?.gtuRecognition
                  ? `${profile.facultyId} (${profile.gtuRecognition})`
                  : profile?.facultyId || "—"
              }
              readOnly
            />
          </div>

          <div className="fset-item">
            <label>Department &amp; Designation</label>
            <input
              type="text"
              value={
                [profile?.department, profile?.designation]
                  .filter(Boolean)
                  .join(" — ") || "—"
              }
              readOnly
            />
          </div>

          <div className="fset-item">
            <label>Official Registered Email</label>
            <input type="email" value={profile?.email || "—"} readOnly />
          </div>
        </section>

        {/* NOTIFICATION CHANNELS */}
        <section className="fset-card" aria-labelledby="fset-notif-title">
          <div className="fset-card-title">
            <Bell size={20} aria-hidden="true" />
            <h2 id="fset-notif-title">Teaching Notification Channels</h2>
          </div>

          <div className="fset-toggle-row">
            <div>
              <label htmlFor={subToggleId} className="fset-toggle-label">
                Student Coursework Submissions
              </label>
              <p className="fset-toggle-help">
                Receive alerts when students upload new assignments
              </p>
            </div>
            <input
              id={subToggleId}
              type="checkbox"
              checked={preferences.submissionAlerts}
              disabled={savingPrefs}
              onChange={() => handleToggleAlert("submissionAlerts")}
            />
          </div>

          <div className="fset-toggle-row">
            <div>
              <label htmlFor={examToggleId} className="fset-toggle-label">
                GTU Marks Entry &amp; Exam Deadlines
              </label>
              <p className="fset-toggle-help">
                Reminders for mid-semester and continuous evaluation locks
              </p>
            </div>
            <input
              id={examToggleId}
              type="checkbox"
              checked={preferences.examDutyAlerts}
              disabled={savingPrefs}
              onChange={() => handleToggleAlert("examDutyAlerts")}
            />
          </div>

          <div className="fset-toggle-row">
            <div>
              <label htmlFor={circToggleId} className="fset-toggle-label">
                IQAC &amp; Department Circulars
              </label>
              <p className="fset-toggle-help">
                NBA accreditation updates and administrative orders
              </p>
            </div>
            <input
              id={circToggleId}
              type="checkbox"
              checked={preferences.departmentCirculars}
              disabled={savingPrefs}
              onChange={() => handleToggleAlert("departmentCirculars")}
            />
          </div>
        </section>

        {/* LECTURE SLOT PREFERENCES */}
        <section className="fset-card" aria-labelledby="fset-slot-title">
          <div className="fset-card-title">
            <Calendar size={20} aria-hidden="true" />
            <h2 id="fset-slot-title">Lecture Slot Preferences</h2>
          </div>

          <form onSubmit={handleSaveWorkloadPreferences} className="fset-form-stack">
            <div className="fset-item">
              <label htmlFor={slotSelectId}>Preferred Lecture Slots</label>
              <select
                id={slotSelectId}
                value={preferences.preferredSlot}
                disabled={savingPrefs}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    preferredSlot: e.target.value,
                  }))
                }
              >
                {allowedSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="fset-item">
              <label htmlFor={consultId}>Weekly Consultation &amp; Research Window</label>
              <input
                id={consultId}
                type="text"
                maxLength={120}
                value={preferences.consultationHours}
                disabled={savingPrefs}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    consultationHours: e.target.value,
                  }))
                }
                placeholder="e.g. Friday Afternoon (02:00 PM – 04:10 PM)"
              />
            </div>

            <button
              type="submit"
              className="fset-btn fset-btn--primary"
              disabled={savingPrefs}
            >
              <Save size={16} />
              {savingPrefs ? "Saving Preferences..." : "Save Slot Preferences"}
            </button>
          </form>
        </section>

        {/* PASSWORD & SESSION ACTIONS */}
        <section className="fset-card fset-card--actions" aria-labelledby="fset-sec-title">
          <div className="fset-card-title">
            <Lock size={20} aria-hidden="true" />
            <h2 id="fset-sec-title">Password &amp; Session</h2>
          </div>

          <p className="fset-security-note">
            Passwords must be at least 8 characters long and include both letters and numbers.
          </p>

          <button
            type="button"
            className="fset-btn fset-btn--primary"
            onClick={() => {
              setPwdError("");
              setShowPasswordModal(true);
            }}
          >
            <ShieldCheck size={17} />
            Change Portal Password
          </button>

          <button
            type="button"
            className="fset-btn fset-btn--danger"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Logout of Faculty Portal
          </button>
        </section>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div
          className="fset-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fset-pwd-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !changingPassword) {
              setShowPasswordModal(false);
            }
          }}
        >
          <div className="fset-modal">
            <div className="fset-modal-header">
              <div>
                <h2 id="fset-pwd-modal-title">Change Faculty Password</h2>
                <p>Verify your current password before setting a new one.</p>
              </div>
              <button
                type="button"
                className="fset-close-btn"
                onClick={() => !changingPassword && setShowPasswordModal(false)}
                aria-label="Close password dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="fset-modal-body">
              {pwdError && (
                <div className="fset-banner fset-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{pwdError}</span>
                </div>
              )}

              <div className="fset-item">
                <label htmlFor={currentPwdId}>Current Password</label>
                <input
                  id={currentPwdId}
                  type="password"
                  placeholder="Enter current password"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData((prev) => ({
                      ...prev,
                      currentPassword: e.target.value,
                    }))
                  }
                  disabled={changingPassword}
                  required
                />
              </div>

              <div className="fset-item">
                <label htmlFor={newPwdId}>
                  New Password (8+ characters with letter &amp; number)
                </label>
                <input
                  id={newPwdId}
                  type="password"
                  placeholder="Enter new strong password"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  disabled={changingPassword}
                  required
                />
              </div>

              <div className="fset-item">
                <label htmlFor={confirmPwdId}>Confirm New Password</label>
                <input
                  id={confirmPwdId}
                  type="password"
                  placeholder="Re-enter new password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  disabled={changingPassword}
                  required
                />
              </div>

              <div className="fset-modal-footer">
                <button
                  type="button"
                  className="fset-btn fset-btn--secondary"
                  onClick={() => setShowPasswordModal(false)}
                  disabled={changingPassword}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="fset-btn fset-btn--primary"
                  disabled={changingPassword}
                >
                  {changingPassword ? "Updating..." : "Update Password"}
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
