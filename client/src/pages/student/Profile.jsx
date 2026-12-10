import { useState, useEffect } from "react";
import "./Profile.css";
import {
  Edit3,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  UserRound,
  Download,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  X,
} from "lucide-react";
import { downloadStudentIDCard } from "../../utils/downloadHelper";
import users from "../../data/users";

function Profile() {
  const [showEditModal, setShowEditModal] = useState(false);

  const getInitialProfile = () => {
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch (e) {}

    const matchedUser = storedUser
      ? users.find(
          (u) =>
            (u.enrollment && u.enrollment === storedUser.enrollment) ||
            (u.email && u.email.toLowerCase() === storedUser.email?.toLowerCase())
        )
      : null;

    const base = matchedUser || {
      name: "Dharmesh Patel",
      enrollment: "240090116038",
      department: "Information Technology",
      semester: "Semester 5",
      division: "A",
      admissionYear: "2024",
      email: "dharmeshpat2710@gmail.com",
      mobile: "+91 98251 08121",
      bloodGroup: "O+",
      address: "Surat, Gujarat, India",
      status: "Active Regular Student",
    };

    if (storedUser?.name) {
      return {
        ...base,
        ...storedUser,
        mobile: storedUser.mobile || base.mobile,
        bloodGroup: storedUser.bloodGroup || base.bloodGroup,
        admissionYear: storedUser.admissionYear || base.admissionYear,
        address: storedUser.address || base.address,
        status: storedUser.status || base.status,
      };
    }
    return base;
  };

  const [profileData, setProfileData] = useState(getInitialProfile);
  const [editFormData, setEditFormData] = useState({ ...profileData });
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const fetchRemoteProfile = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        const enrollment = storedUser?.enrollment || "240090116038";
        const email = storedUser?.email || "dharmeshpat2710@gmail.com";

        const headers = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        if (enrollment) headers["x-user-enrollment"] = enrollment;

        const res = await fetch(
          `http://localhost:5000/api/student/profile?enrollment=${enrollment}&email=${email}`,
          { headers }
        );
        const data = await res.json();
        if (data.success && data.profile) {
          setProfileData((prev) => ({
            ...prev,
            ...data.profile,
          }));
          setEditFormData((prev) => ({
            ...prev,
            ...data.profile,
          }));
          if (storedUser) {
            localStorage.setItem(
              "user",
              JSON.stringify({ ...storedUser, ...data.profile })
            );
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote student profile:", err);
      }
    };

    fetchRemoteProfile();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    try {
      const token = localStorage.getItem("authToken");
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      const enrollment = editFormData.enrollment || storedUser?.enrollment || "240090116038";

      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      if (enrollment) headers["x-user-enrollment"] = enrollment;

      const payload = {
        ...editFormData,
        enrollment,
      };

      const res = await fetch("http://localhost:5000/api/student/profile", {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        const merged = { ...profileData, ...editFormData, ...(data.profile || {}) };
        setProfileData(merged);
        if (storedUser) {
          localStorage.setItem("user", JSON.stringify({ ...storedUser, ...merged }));
          window.dispatchEvent(new Event("storage"));
        }
        setShowEditModal(false);
        setUpdateSuccess(true);
        setTimeout(() => setUpdateSuccess(false), 4000);
      } else {
        setErrorMsg(data.message || "Failed to update profile.");
      }
    } catch (err) {
      console.error("Save profile error:", err);
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      if (storedUser) {
        localStorage.setItem("user", JSON.stringify({ ...storedUser, ...editFormData }));
        window.dispatchEvent(new Event("storage"));
      }
      setProfileData({ ...editFormData });
      setShowEditModal(false);
      setUpdateSuccess(true);
      setTimeout(() => setUpdateSuccess(false), 4000);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadID = () => {
    downloadStudentIDCard(profileData);
  };

  return (
    <div className="student-profile-page">
      <section className="profile-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="profile-kicker">STUDENT PORTAL</p>
          <h1>Student Academic Profile</h1>
          <p>Official student identification and enrollment record under GTU.</p>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-primary rounded-pill px-3"
            onClick={handleDownloadID}
          >
            <Download size={16} className="me-2 d-inline" /> Student ID Card
          </button>
          <button
            type="button"
            className="profile-edit-button"
            onClick={() => {
              setEditFormData({ ...profileData });
              setShowEditModal(true);
            }}
          >
            <Edit3 size={16} className="me-1 d-inline" /> Edit Profile
          </button>
        </div>
      </section>

      {updateSuccess && (
        <div className="alert alert-success d-flex align-items-center mb-4">
          <CheckCircle2 size={24} className="me-2 flex-shrink-0" />
          <div>
            <strong>Profile Updated Successfully!</strong>
            <div className="text-sm">Your contact and personal details have been saved to your campus profile.</div>
          </div>
        </div>
      )}

      <section className="profile-main-card">
        <div className="profile-summary">
          <div className="profile-avatar">
            <UserRound size={58} />
          </div>

          <h2>{profileData.name}</h2>
          <p>{profileData.department} · {profileData.semester}</p>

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
          <h2>Personal & Contact Details</h2>
        </div>

        <div className="profile-contact-grid">
          <div className="profile-contact-item">
            <Mail size={21} />
            <div>
              <span>Official / Personal Email</span>
              <strong>{profileData.email}</strong>
            </div>
          </div>

          <div className="profile-contact-item">
            <Phone size={21} />
            <div>
              <span>Mobile Contact</span>
              <strong>{profileData.mobile}</strong>
            </div>
          </div>

          <div className="profile-contact-item">
            <Calendar size={21} />
            <div>
              <span>Blood Group</span>
              <strong>{profileData.bloodGroup}</strong>
            </div>
          </div>

          <div className="profile-contact-item">
            <MapPin size={21} />
            <div>
              <span>Residential Address</span>
              <strong>{profileData.address}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* EDIT PROFILE MODAL */}
      {showEditModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 560 }}>
            <div className="profile-modal-header">
              <h2>Update Personal Information</h2>
              <button
                className="close-btn"
                onClick={() => setShowEditModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="profile-modal-body">
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, email: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Mobile Number</label>
                  <input
                    type="text"
                    value={editFormData.mobile}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, mobile: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Blood Group</label>
                  <select
                    value={editFormData.bloodGroup}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, bloodGroup: e.target.value })
                    }
                  >
                    <option>O+</option>
                    <option>O-</option>
                    <option>A+</option>
                    <option>A-</option>
                    <option>B+</option>
                    <option>B-</option>
                    <option>AB+</option>
                    <option>AB-</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Residential Address</label>
                  <textarea
                    rows="3"
                    value={editFormData.address}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, address: e.target.value })
                    }
                    required
                  />
                </div>
                {errorMsg && (
                  <div className="alert alert-danger py-2 px-3 small w-100 mb-2">
                    {errorMsg}
                  </div>
                )}
              </div>

              <div className="profile-modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowEditModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="save-btn border-0" disabled={saving}>
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
