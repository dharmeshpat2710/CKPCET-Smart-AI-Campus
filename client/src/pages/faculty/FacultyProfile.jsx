import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  Briefcase,
  BookOpen,
  Award,
  Clock3,
  MapPin,
  Edit,
  Download,
  Lock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  ShieldCheck,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./FacultyProfile.css";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function FacultyProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [updateMsg, setUpdateMsg] = useState("");

  // Edit profile modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    mobile: "",
    specialization: "",
    office: "",
    officeHours: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Change password modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("faculty_profile");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchProfile = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }

    if (!token || !storedUser || storedUser.role !== "faculty") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setPageError("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/profile`, {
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
        throw new Error(data?.message || "Failed to load faculty profile.");
      }

      setProfile(data.profile);
      setMetrics(
        data.metrics || {
          activeCourses: 0,
          totalStudents: 0,
          lecturesTaken: 0,
          avgAttendance: 0,
        }
      );
    } catch (err) {
      setPageError(err.message || "Unable to connect to campus server.");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (showEditModal && !saving) {
        setShowEditModal(false);
      } else if (showPasswordModal && !passwordSaving) {
        setShowPasswordModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showEditModal, saving, showPasswordModal, passwordSaving]);

  const handleOpenEditModal = () => {
    if (!profile) return;
    setEditError("");
    setEditForm({
      name: profile.name || "",
      mobile: profile.mobile || "",
      specialization: profile.specialization || "",
      office: profile.office || "",
      officeHours: profile.officeHours || "",
      bio: profile.bio || "",
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setSaving(true);
    setEditError("");
    setUpdateMsg("");

    try {
      const res = await fetch(`${API_BASE_URL}/faculty/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || "Failed to update faculty profile.");
      }

      setProfile(data.profile);
      if (data.metrics) setMetrics(data.metrics);

      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (storedUser) {
          localStorage.setItem(
            "user",
            JSON.stringify({ ...storedUser, name: data.profile.name })
          );
          window.dispatchEvent(new Event("faculty_profile_updated"));
        }
      } catch {
        // ignore storage sync errors
      }

      setShowEditModal(false);
      setUpdateMsg(data.message || "Faculty profile updated successfully.");
      setTimeout(() => setUpdateMsg(""), 4500);
    } catch (err) {
      setEditError(err.message || "Unable to save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPasswordModal = () => {
    setPasswordError("");
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordSaving) return;

    const { currentPassword, newPassword, confirmPassword } = passwordForm;
    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setPasswordError(
        "New password must be at least 8 characters and include at least one letter and one number."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setPasswordSaving(true);
    setPasswordError("");

    try {
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to update password.");
      }

      setShowPasswordModal(false);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setUpdateMsg(data.message || "Password updated successfully.");
      setTimeout(() => setUpdateMsg(""), 4500);
    } catch (err) {
      setPasswordError(err.message || "Could not update password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDownloadProfile = () => {
    if (!profile) return;
    const safeName = escapeHtml(profile.name);
    const safeDesignation = escapeHtml(profile.designation || "Not specified");
    const safeDepartment = escapeHtml(profile.department || "Not specified");
    const safeFacultyId = escapeHtml(profile.facultyId || "N/A");
    const safeGtuCode = escapeHtml(profile.gtuCode || "Not specified");
    const safeBio = escapeHtml(profile.bio || "No biography provided.");
    const safeQual = escapeHtml(profile.qualification || "Not specified");
    const safeSpec = escapeHtml(profile.specialization || "Not specified");
    const safeExp = escapeHtml(profile.experience || "0 Years");
    const safeSubjects = escapeHtml(profile.subjects || "None assigned");
    const safeOffice = escapeHtml(profile.office || "Not specified");
    const safeHours = escapeHtml(profile.officeHours || "Not specified");
    const safeEmail = escapeHtml(profile.email || "Not specified");
    const safeMobile = escapeHtml(profile.mobile || "Not specified");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Faculty Profile - ${safeName}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 32px; line-height: 1.6; color: #0f172a; }
    h1 { color: #0b3c7a; margin-bottom: 4px; }
    h2 { color: #1e3a8a; margin-top: 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
    th { background: #f1f5f9; width: 220px; }
  </style>
</head>
<body>
  <h1>C.K. Pithawala College of Engineering &amp; Technology</h1>
  <h2>Faculty Profile: ${safeName}</h2>
  <p><strong>Designation:</strong> ${safeDesignation} | <strong>Department:</strong> ${safeDepartment}</p>
  <p><strong>Faculty ID:</strong> ${safeFacultyId} | <strong>GTU Recognition:</strong> ${safeGtuCode}</p>
  <hr />
  <h3>Academic Overview</h3>
  <p>${safeBio}</p>
  <table>
    <tr><th>Qualification</th><td>${safeQual}</td></tr>
    <tr><th>Specialization</th><td>${safeSpec}</td></tr>
    <tr><th>Experience</th><td>${safeExp}</td></tr>
    <tr><th>Assigned Subjects</th><td>${safeSubjects}</td></tr>
    <tr><th>Office &amp; Hours</th><td>${safeOffice} (${safeHours})</td></tr>
    <tr><th>Email &amp; Mobile</th><td>${safeEmail} | ${safeMobile}</td></tr>
  </table>
</body>
</html>`;

    const fileSlug = String(profile.facultyId || "faculty").replace(/[^a-zA-Z0-9_-]/g, "_");
    downloadBlob(`Faculty_Profile_${fileSlug}.html`, html);
  };

  if (loading) {
    return (
      <div className="fp-page">
        <div className="fp-state" role="status" aria-live="polite">
          <div className="fp-spinner" aria-hidden="true" />
          <h2>Loading Faculty Profile</h2>
          <p>Retrieving your verified academic credentials and teaching metrics...</p>
        </div>
      </div>
    );
  }

  if (pageError || !profile) {
    return (
      <div className="fp-page">
        <div className="fp-state fp-state--error" role="alert">
          <AlertCircle size={32} className="fp-state-icon--error" />
          <h2>Could not load profile</h2>
          <p>{pageError || "Faculty profile data is unavailable."}</p>
          <button type="button" className="fp-btn fp-btn--primary" onClick={fetchProfile}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const m = metrics || {
    activeCourses: 0,
    totalStudents: 0,
    lecturesTaken: 0,
    avgAttendance: 0,
  };

  return (
    <div className="fp-page">
      <header className="fp-header">
        <div className="fp-header-left">
          <div className="fp-avatar-badge" aria-hidden="true">
            <GraduationCap size={38} />
          </div>
          <div>
            <p className="fp-kicker">FACULTY DOSSIER</p>
            <h1>{profile.name}</h1>
            {profile.designation && <p className="fp-designation">{profile.designation}</p>}
            <p className="fp-subtitle">
              {profile.department || "Department"} · CKPCET Surat (GTU Code 009)
            </p>
          </div>
        </div>

        <div className="fp-header-actions">
          <button
            type="button"
            className="fp-btn fp-btn--secondary"
            onClick={handleOpenEditModal}
          >
            <Edit size={16} aria-hidden="true" />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            className="fp-btn fp-btn--primary"
            onClick={handleDownloadProfile}
          >
            <Download size={16} aria-hidden="true" />
            <span>Download Profile</span>
          </button>
        </div>
      </header>

      {updateMsg && (
        <div className="fp-banner fp-banner--success" role="status">
          <CheckCircle2 size={18} />
          <span>{updateMsg}</span>
        </div>
      )}

      <div className="fp-grid">
        {/* PERSONAL & GTU CREDENTIALS */}
        <section className="fp-card">
          <h2>Personal &amp; Institutional Details</h2>

          <div className="fp-info-row">
            <User size={17} aria-hidden="true" />
            <span>Faculty ID</span>
            <strong>{profile.facultyId || "Not assigned"}</strong>
          </div>

          <div className="fp-info-row">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>GTU Code</span>
            <strong>{profile.gtuCode || "Not specified"}</strong>
          </div>

          <div className="fp-info-row">
            <Mail size={17} aria-hidden="true" />
            <span>Email</span>
            <strong>{profile.email || "Not specified"}</strong>
          </div>

          <div className="fp-info-row">
            <Phone size={17} aria-hidden="true" />
            <span>Mobile</span>
            <strong>{profile.mobile || "Not specified"}</strong>
          </div>

          <div className="fp-info-row">
            <Building2 size={17} aria-hidden="true" />
            <span>Department</span>
            <strong>{profile.department || "Not specified"}</strong>
          </div>

          <div className="fp-card-footer">
            <button
              type="button"
              className="fp-btn fp-btn--secondary fp-btn--sm"
              onClick={handleOpenPasswordModal}
            >
              <Lock size={15} aria-hidden="true" />
              <span>Change Password</span>
            </button>
          </div>
        </section>

        {/* ACADEMIC & TEACHING DETAILS */}
        <section className="fp-card">
          <h2>Academic &amp; Teaching Details</h2>

          <div className="fp-info-row">
            <GraduationCap size={17} aria-hidden="true" />
            <span>Qualification</span>
            <strong>{profile.qualification || "Not specified"}</strong>
          </div>

          <div className="fp-info-row">
            <BookOpen size={17} aria-hidden="true" />
            <span>Specialization</span>
            <strong>{profile.specialization || "Not specified"}</strong>
          </div>

          <div className="fp-info-row">
            <Briefcase size={17} aria-hidden="true" />
            <span>Experience</span>
            <strong>{profile.experience || `${Number(profile.experienceYears ?? 0)} Years`}</strong>
          </div>

          <div className="fp-info-row">
            <BookOpen size={17} aria-hidden="true" />
            <span>Assigned Subjects</span>
            <strong>{profile.subjects || "No courses assigned"}</strong>
          </div>
        </section>

        {/* TEACHING METRICS */}
        <section className="fp-card">
          <h2>Semester Teaching Metrics</h2>

          <div className="fp-metrics-grid">
            <div className="fp-metric-box">
              <h3>{Number(m.activeCourses ?? 0)}</h3>
              <p>Active Courses</p>
            </div>

            <div className="fp-metric-box">
              <h3>{Number(m.totalStudents ?? 0)}</h3>
              <p>Total Students</p>
            </div>

            <div className="fp-metric-box">
              <h3>{Number(m.lecturesTaken ?? 0)}</h3>
              <p>Lectures Taken</p>
            </div>

            <div className="fp-metric-box">
              <h3>{Number(m.avgAttendance ?? 0)}%</h3>
              <p>Avg. Attendance</p>
            </div>
          </div>
        </section>

        {/* RESEARCH & PUBLICATIONS */}
        <section className="fp-card fp-card--span2">
          <h2>Research &amp; Honors</h2>

          <div className="fp-info-row">
            <Award size={17} aria-hidden="true" />
            <span>Publications</span>
            <strong>{Number(profile.publicationsCount ?? 0)}</strong>
          </div>

          <div className="fp-info-row">
            <Award size={17} aria-hidden="true" />
            <span>Patents</span>
            <strong>{Number(profile.patentsCount ?? 0)}</strong>
          </div>

          <div className="fp-info-row">
            <Award size={17} aria-hidden="true" />
            <span>Funded Grants</span>
            <strong>{profile.fundedGrants || "None recorded"}</strong>
          </div>

          <div className="fp-info-row">
            <Award size={17} aria-hidden="true" />
            <span>Biography</span>
            <strong>{profile.bio || "No biography added."}</strong>
          </div>
        </section>

        {/* OFFICE & CONSULTATION HOURS */}
        <section className="fp-card">
          <h2>Office &amp; Student Hours</h2>

          <div className="fp-info-row">
            <MapPin size={17} aria-hidden="true" />
            <span>Office Location</span>
            <strong>{profile.office || "Not specified"}</strong>
          </div>

          <div className="fp-info-row">
            <Clock3 size={17} aria-hidden="true" />
            <span>Consultation Hours</span>
            <strong>{profile.officeHours || "Not specified"}</strong>
          </div>
        </section>
      </div>

      {/* EDIT PROFILE MODAL */}
      {showEditModal && (
        <div
          className="fp-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fp-edit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setShowEditModal(false);
          }}
        >
          <div className="fp-modal">
            <div className="fp-modal-header">
              <h2 id="fp-edit-title">Edit Faculty Information</h2>
              <button
                type="button"
                className="fp-close-btn"
                onClick={() => !saving && setShowEditModal(false)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="fp-modal-body">
              {editError && (
                <div className="fp-banner fp-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="fp-form-row">
                <div className="fp-field">
                  <label htmlFor="fp-edit-name">Full Name</label>
                  <input
                    id="fp-edit-name"
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>

                <div className="fp-field">
                  <label htmlFor="fp-edit-mobile">Mobile Number</label>
                  <input
                    id="fp-edit-mobile"
                    type="text"
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="fp-field">
                <label htmlFor="fp-edit-spec">Specialization</label>
                <input
                  id="fp-edit-spec"
                  type="text"
                  value={editForm.specialization}
                  onChange={(e) =>
                    setEditForm({ ...editForm, specialization: e.target.value })
                  }
                  required
                />
              </div>

              <div className="fp-form-row">
                <div className="fp-field">
                  <label htmlFor="fp-edit-office">Office Location</label>
                  <input
                    id="fp-edit-office"
                    type="text"
                    value={editForm.office}
                    onChange={(e) => setEditForm({ ...editForm, office: e.target.value })}
                    required
                  />
                </div>

                <div className="fp-field">
                  <label htmlFor="fp-edit-hours">Office Hours</label>
                  <input
                    id="fp-edit-hours"
                    type="text"
                    value={editForm.officeHours}
                    onChange={(e) =>
                      setEditForm({ ...editForm, officeHours: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="fp-field">
                <label htmlFor="fp-edit-bio">Academic Biography</label>
                <textarea
                  id="fp-edit-bio"
                  rows={3}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                />
              </div>

              <div className="fp-modal-footer">
                <button
                  type="button"
                  className="fp-btn fp-btn--secondary"
                  onClick={() => setShowEditModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="fp-btn fp-btn--primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div
          className="fp-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fp-pwd-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !passwordSaving) {
              setShowPasswordModal(false);
            }
          }}
        >
          <div className="fp-modal fp-modal--compact">
            <div className="fp-modal-header">
              <h2 id="fp-pwd-title">Change Password</h2>
              <button
                type="button"
                className="fp-close-btn"
                onClick={() => !passwordSaving && setShowPasswordModal(false)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="fp-modal-body">
              {passwordError && (
                <div className="fp-banner fp-banner--error" role="alert">
                  <AlertCircle size={16} />
                  <span>{passwordError}</span>
                </div>
              )}

              <div className="fp-field">
                <label htmlFor="fp-pwd-current">Current Password</label>
                <input
                  id="fp-pwd-current"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  required
                />
              </div>

              <div className="fp-field">
                <label htmlFor="fp-pwd-new">
                  New Password (8+ chars with a letter and a number)
                </label>
                <input
                  id="fp-pwd-new"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  required
                />
              </div>

              <div className="fp-field">
                <label htmlFor="fp-pwd-confirm">Confirm New Password</label>
                <input
                  id="fp-pwd-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                  required
                />
              </div>

              <div className="fp-modal-footer">
                <button
                  type="button"
                  className="fp-btn fp-btn--secondary"
                  onClick={() => setShowPasswordModal(false)}
                  disabled={passwordSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="fp-btn fp-btn--primary"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyProfile;
