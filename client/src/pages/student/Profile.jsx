import { useState, useEffect, useCallback, useRef, useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  Edit3,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  UserRound,
  Download,
  Droplet,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadStudentIDCard } from "../../utils/downloadHelper";
import "./Profile.css";

const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

function Profile() {
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const modalTitleId = useId();
  const nameInputId = useId();
  const emailInputId = useId();
  const newEmailInputId = useId();
  const emailOtpInputId = useId();
  const mobileInputId = useId();
  const bloodGroupInputId = useId();
  const addressInputId = useId();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    mobile: "",
    bloodGroup: "O+",
    address: "",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [successBanner, setSuccessBanner] = useState("");

  // Email change via OTP state
  const [showEmailChange, setShowEmailChange] = useState(false);
  const [emailStep, setEmailStep] = useState("input"); // "input" | "otp"
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailVerifying, setEmailVerifying] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailNotice, setEmailNotice] = useState("");

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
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

    if (!token || !storedUser || storedUser.role !== "student") {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/profile`, {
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
        throw new Error(data?.message || "Failed to load student profile.");
      }

      setProfileData(data.profile);
      setEditFormData({
        mobile: data.profile.mobile || "",
        bloodGroup: data.profile.bloodGroup || "O+",
        address: data.profile.address || "",
      });

      // Keep topbar header identity synced without storing passwords
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...storedUser,
          name: data.profile.name,
          email: data.profile.email,
          enrollment: data.profile.enrollment,
          department: data.profile.department,
          semester: data.profile.semester,
          division: data.profile.division,
          mobile: data.profile.mobile,
          bloodGroup: data.profile.bloodGroup,
          address: data.profile.address,
        })
      );
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      setLoadError(err.message || "Unable to connect to campus server.");
      setProfileData(null);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const closeEditModal = useCallback(() => {
    if (saving || emailSending || emailVerifying) return;
    setShowEditModal(false);
    setSaveError("");
    setShowEmailChange(false);
    setEmailStep("input");
    setEmailError("");
    setEmailNotice("");
    setEmailOtp("");
  }, [saving, emailSending, emailVerifying]);

  // Sync React modal state with native <dialog> top-layer modal API
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (showEditModal && !dialog.open) {
      dialog.showModal();
    } else if (!showEditModal && dialog.open) {
      dialog.close();
    }
  }, [showEditModal]);

  const openEditModal = () => {
    if (!profileData) return;
    setEditFormData({
      mobile: profileData.mobile || "",
      bloodGroup: profileData.bloodGroup || "O+",
      address: profileData.address || "",
    });
    setSaveError("");
    setShowEmailChange(false);
    setEmailStep("input");
    setNewEmail("");
    setEmailOtp("");
    setEmailError("");
    setEmailNotice("");
    setShowEditModal(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mobile: editFormData.mobile.trim(),
          bloodGroup: editFormData.bloodGroup,
          address: editFormData.address.trim(),
        }),
      });

      if (res.status === 401 || res.status === 403) {
        setShowEditModal(false);
        handleUnauthorized();
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Unexpected response from campus server.");
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || "Failed to update profile.");
      }

      setProfileData(data.profile);
      setEditFormData({
        mobile: data.profile.mobile || "",
        bloodGroup: data.profile.bloodGroup || "O+",
        address: data.profile.address || "",
      });

      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (storedUser) {
          localStorage.setItem(
            "user",
            JSON.stringify({
              ...storedUser,
              mobile: data.profile.mobile,
              bloodGroup: data.profile.bloodGroup,
              address: data.profile.address,
            })
          );
          window.dispatchEvent(new Event("storage"));
        }
      } catch {
        // Ignore storage write issue
      }

      setShowEditModal(false);
      setSuccessBanner(
        "Your contact details (mobile, blood group, and address) have been saved."
      );
      setTimeout(() => setSuccessBanner(""), 4500);
    } catch (err) {
      // Keep popup open with user's input and show error
      setSaveError(err.message || "Could not save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmailOtp = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const trimmed = newEmail.trim();
    if (!trimmed) {
      setEmailError("Please enter a new email address.");
      return;
    }

    setEmailSending(true);
    setEmailError("");
    setEmailNotice("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/profile/email-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newEmail: trimmed }),
      });

      if (res.status === 401 || res.status === 403) {
        setShowEditModal(false);
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not send verification OTP.");
      }

      setEmailStep("otp");
      setEmailOtp("");
      setEmailNotice(data.message || `OTP sent to ${trimmed}.`);
    } catch (err) {
      setEmailError(err.message || "Failed to send OTP.");
    } finally {
      setEmailSending(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      handleUnauthorized();
      return;
    }

    const cleanOtp = emailOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setEmailError("Please enter the 6-digit numeric OTP code.");
      return;
    }

    setEmailVerifying(true);
    setEmailError("");

    try {
      const res = await fetch(`${API_BASE_URL}/student/profile/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          newEmail: newEmail.trim(),
          otpCode: cleanOtp,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        setShowEditModal(false);
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.profile) {
        throw new Error(data?.message || "OTP verification failed.");
      }

      setProfileData(data.profile);
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (storedUser) {
          localStorage.setItem(
            "user",
            JSON.stringify({ ...storedUser, email: data.profile.email })
          );
          window.dispatchEvent(new Event("storage"));
        }
      } catch {
        // Ignore storage write issue
      }

      setShowEmailChange(false);
      setEmailStep("input");
      setNewEmail("");
      setEmailOtp("");
      setEmailNotice("");
      setSuccessBanner(
        `Email verified and updated to ${data.profile.email}.`
      );
      setTimeout(() => setSuccessBanner(""), 4500);
    } catch (err) {
      setEmailError(err.message || "Could not verify OTP.");
    } finally {
      setEmailVerifying(false);
    }
  };

  const handleDialogPointerDown = (e) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    pressedOutsideRef.current =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
  };

  const handleDialogPointerUp = (e) => {
    const dialog = dialogRef.current;
    if (!dialog || !pressedOutsideRef.current) return;
    pressedOutsideRef.current = false;
    const rect = dialog.getBoundingClientRect();
    const isOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (isOutside) {
      closeEditModal();
    }
  };

  if (loading) {
    return (
      <div className="student-profile-page">
        <div className="profile-state-card" role="status" aria-live="polite">
          <div className="profile-spinner" aria-hidden="true" />
          <h2>Loading your profile</h2>
          <p>Retrieving your verified GTU academic and contact details...</p>
        </div>
      </div>
    );
  }

  if (loadError || !profileData) {
    return (
      <div className="student-profile-page">
        <div className="profile-state-card profile-state-card--error" role="alert">
          <AlertCircle size={32} className="profile-state-error-icon" />
          <h2>Could not load student profile</h2>
          <p>{loadError || "Profile information is currently unavailable."}</p>
          <button
            type="button"
            className="profile-retry-btn"
            onClick={fetchProfile}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="student-profile-page">
      <section className="profile-header">
        <div>
          <p className="profile-kicker">STUDENT PORTAL</p>
          <h1>Student Academic Profile</h1>
          <p>Official student identification and enrollment record under GTU.</p>
        </div>

        <div className="profile-header-actions">
          <button
            type="button"
            className="profile-id-button"
            onClick={() => downloadStudentIDCard(profileData)}
          >
            <Download size={16} />
            <span>Student ID Card</span>
          </button>
          <button
            type="button"
            className="profile-edit-button"
            onClick={openEditModal}
          >
            <Edit3 size={16} />
            <span>Edit Profile</span>
          </button>
        </div>
      </section>

      {successBanner && (
        <div className="profile-alert profile-alert--success" role="status">
          <CheckCircle2 size={22} />
          <div>
            <strong>Profile Updated Successfully</strong>
            <div>{successBanner}</div>
          </div>
        </div>
      )}

      <section className="profile-main-card">
        <div className="profile-summary">
          <div className="profile-avatar">
            <UserRound size={58} />
          </div>

          <h2>{profileData.name}</h2>
          <p>
            {profileData.department} · {profileData.semester}
          </p>

          <span className="profile-status">{profileData.status}</span>
        </div>

        <div className="profile-details">
          <div className="profile-details-header">
            <GraduationCap size={22} />
            <h2>Academic Details</h2>
          </div>

          <div className="profile-details-grid">
            <div>
              <span>Enrollment Number</span>
              <strong>{profileData.enrollment}</strong>
            </div>

            <div>
              <span>Department</span>
              <strong>{profileData.department}</strong>
            </div>

            <div>
              <span>Current Semester</span>
              <strong>{profileData.semester}</strong>
            </div>

            <div>
              <span>Class Division</span>
              <strong>Division {profileData.division}</strong>
            </div>

            <div>
              <span>Admission Year</span>
              <strong>{profileData.admissionYear}</strong>
            </div>

            <div>
              <span>University Affiliation</span>
              <strong className="profile-good-status">GTU (Ahmedabad)</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="profile-contact-card">
        <div className="profile-details-header">
          <UserRound size={22} />
          <h2>Personal &amp; Contact Details</h2>
        </div>

        <div className="profile-contact-grid">
          <div className="profile-contact-item">
            <Mail size={21} />
            <div>
              <span>Official / Personal Email</span>
              <strong>{profileData.email || "Not set"}</strong>
            </div>
          </div>

          <div className="profile-contact-item">
            <Phone size={21} />
            <div>
              <span>Mobile Contact</span>
              <strong>{profileData.mobile || "Not set"}</strong>
            </div>
          </div>

          <div className="profile-contact-item">
            <Droplet size={21} />
            <div>
              <span>Blood Group</span>
              <strong>{profileData.bloodGroup || "Not set"}</strong>
            </div>
          </div>

          <div className="profile-contact-item">
            <MapPin size={21} />
            <div>
              <span>Residential Address</span>
              <strong>{profileData.address || "Not set"}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Native Accessible Modal Dialog */}
      <dialog
        ref={dialogRef}
        className="profile-dialog"
        aria-labelledby={modalTitleId}
        onCancel={(e) => {
          e.preventDefault();
          closeEditModal();
        }}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
      >
        <div className="profile-dialog-inner">
          <div className="profile-modal-header">
            <h1 id={modalTitleId}>Update Personal Information</h1>
            <button
              type="button"
              className="close-btn"
              aria-label="Close modal"
              onClick={closeEditModal}
              disabled={saving || emailSending || emailVerifying}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSaveProfile} noValidate>
            <div className="profile-modal-body">
              {/* Full Name (Read-only) */}
              <div className="form-group">
                <label htmlFor={nameInputId}>Full Name (Read-only)</label>
                <input
                  id={nameInputId}
                  type="text"
                  value={profileData.name || ""}
                  readOnly
                  disabled
                />
              </div>

              {/* Verified Email + OTP Change Trigger */}
              <div className="form-group">
                <label htmlFor={emailInputId}>Email Address</label>
                <div className="email-readonly-row">
                  <input
                    id={emailInputId}
                    type="email"
                    value={profileData.email || ""}
                    readOnly
                    disabled
                  />
                  <button
                    type="button"
                    className="email-change-toggle-btn"
                    onClick={() => {
                      setShowEmailChange((prev) => !prev);
                      setEmailError("");
                      setEmailNotice("");
                    }}
                  >
                    {showEmailChange ? "Hide" : "Change"}
                  </button>
                </div>
              </div>

              {/* OTP Verification Panel for Email Change */}
              {showEmailChange && (
                <div className="email-otp-card full-width">
                  <div className="email-otp-title">
                    <ShieldCheck size={16} />
                    <span>Verify New Email via OTP</span>
                  </div>

                  {emailStep === "input" ? (
                    <div className="email-otp-controls">
                      <div className="form-group">
                        <label htmlFor={newEmailInputId}>New Email Address</label>
                        <input
                          id={newEmailInputId}
                          type="email"
                          placeholder="Enter new email address"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          disabled={emailSending}
                        />
                      </div>
                      <button
                        type="button"
                        className="otp-action-btn"
                        onClick={handleSendEmailOtp}
                        disabled={emailSending}
                      >
                        {emailSending ? "Sending..." : "Send OTP"}
                      </button>
                    </div>
                  ) : (
                    <div className="email-otp-controls">
                      <div className="form-group">
                        <label htmlFor={emailOtpInputId}>
                          6-Digit OTP sent to {newEmail}
                        </label>
                        <input
                          id={emailOtpInputId}
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter 6-digit OTP"
                          value={emailOtp}
                          onChange={(e) =>
                            setEmailOtp(e.target.value.replace(/\D/g, ""))
                          }
                          disabled={emailVerifying}
                        />
                      </div>
                      <div className="email-otp-actions-row">
                        <button
                          type="button"
                          className="otp-secondary-btn"
                          onClick={() => {
                            setEmailStep("input");
                            setEmailError("");
                          }}
                          disabled={emailVerifying}
                        >
                          Change Email
                        </button>
                        <button
                          type="button"
                          className="otp-action-btn"
                          onClick={handleVerifyEmailOtp}
                          disabled={emailVerifying}
                        >
                          {emailVerifying ? "Verifying..." : "Verify & Update Email"}
                        </button>
                      </div>
                    </div>
                  )}

                  {emailNotice && (
                    <p className="email-otp-msg email-otp-msg--info">
                      {emailNotice}
                    </p>
                  )}
                  {emailError && (
                    <p className="email-otp-msg email-otp-msg--error" role="alert">
                      {emailError}
                    </p>
                  )}
                </div>
              )}

              {/* Mobile Contact */}
              <div className="form-group">
                <label htmlFor={mobileInputId}>Mobile Number</label>
                <input
                  id={mobileInputId}
                  type="tel"
                  value={editFormData.mobile}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, mobile: e.target.value })
                  }
                  placeholder="+91 98251 08121"
                  required
                  autoFocus
                />
              </div>

              {/* Blood Group */}
              <div className="form-group">
                <label htmlFor={bloodGroupInputId}>Blood Group</label>
                <select
                  id={bloodGroupInputId}
                  value={editFormData.bloodGroup}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      bloodGroup: e.target.value,
                    })
                  }
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              {/* Residential Address */}
              <div className="form-group full-width">
                <label htmlFor={addressInputId}>Residential Address</label>
                <textarea
                  id={addressInputId}
                  rows="3"
                  value={editFormData.address}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      address: e.target.value,
                    })
                  }
                  placeholder="Enter your residential address"
                  required
                />
              </div>

              {saveError && (
                <div className="profile-form-error full-width" role="alert">
                  <AlertCircle size={16} />
                  <span>{saveError}</span>
                </div>
              )}
            </div>

            <div className="profile-modal-footer">
              <button
                type="button"
                className="cancel-btn"
                onClick={closeEditModal}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="save-btn"
                disabled={saving}
              >
                {saving ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  );
}

export default Profile;
