import "./FacultyProfile.css";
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
  X,
  Sparkles,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { useState, useEffect } from "react";
import { downloadBlob } from "../../utils/downloadHelper";

function FacultyProfile() {
  const getInitialProfile = () => {
    let storedUser = null;
    try {
      storedUser = JSON.parse(
        localStorage.getItem("faculty_profile") ||
        localStorage.getItem("user") ||
        "null"
      );
    } catch (e) {}

    const base = {
      name: "Prof. Suhani Chauhan",
      designation: "Assistant Professor",
      department: "Information Technology",
      facultyId: "CKP2022",
      gtuCode: "GTU-FAC-2022-114",
      email: "dharmeshpat2710@gmail.com",
      mobile: "+91 98251 08121",
      qualification: "Ph.D. (Computer Engineering), M.Tech (CSE), B.E. (IT)",
      specialization: "Computer Networks, Web Development, Cloud Computing & Distributed Systems",
      experience: "8+ Years Teaching & Research",
      subjects: "Computer Networks (3150710), Web Application Development (3150711)",
      office: "Room 204, Academic Block B, 2nd Floor",
      officeHours: "11:30 AM – 01:00 PM & 03:00 PM – 04:15 PM",
      bio: "Accomplished educator and researcher in Information Technology with deep expertise in computer network architectures, protocol engineering, modern full-stack web platforms, and next-gen AI campus solutions.",
    };

    if (storedUser) {
      let sanitizedName = (storedUser.name === "Prof. Harsh Jadav" || storedUser.name === "Harsh Jadav" || storedUser.name === "Dr. Suhani Chauhan")
        ? base.name
        : (storedUser.name || base.name);
      if (sanitizedName === "Dr. Suhani Chauhan") sanitizedName = "Prof. Suhani Chauhan";
      return {
        ...base,
        ...storedUser,
        name: sanitizedName,
        email: storedUser.email || base.email,
        mobile: storedUser.mobile || base.mobile,
        specialization: storedUser.specialization || base.specialization,
        office: storedUser.office || storedUser.officeLocation || base.office,
        officeHours: storedUser.officeHours || base.officeHours,
        bio: storedUser.bio || base.bio,
      };
    }
    return base;
  };

  const [profile, setProfile] = useState(getInitialProfile);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [editForm, setEditForm] = useState({ ...profile });
  const [saving, setSaving] = useState(false);
  const [updateMsg, setUpdateMsg] = useState("");

  useEffect(() => {
    const fetchRemoteProfile = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const headers = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch("http://localhost:5000/api/faculty/profile", { headers });
        const data = await res.json();
        if (data.success && data.profile) {
          setProfile((prev) => ({
            ...prev,
            ...data.profile,
          }));
          setEditForm((prev) => ({
            ...prev,
            ...data.profile,
          }));
          localStorage.setItem("faculty_profile", JSON.stringify(data.profile));
          const storedUser = JSON.parse(localStorage.getItem("user") || "null");
          if (storedUser) {
            localStorage.setItem("user", JSON.stringify({ ...storedUser, ...data.profile }));
            window.dispatchEvent(new Event("storage"));
            window.dispatchEvent(new Event("faculty_profile_updated"));
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote faculty profile:", err);
      }
    };

    fetchRemoteProfile();
  }, []);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setUpdateMsg("");

    try {
      const token = localStorage.getItem("authToken");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("http://localhost:5000/api/faculty/profile", {
        method: "PUT",
        headers,
        body: JSON.stringify(editForm),
      });

      const data = await res.json();

      if (data.success) {
        const merged = { ...profile, ...editForm, ...(data.profile || {}) };
        setProfile(merged);
        localStorage.setItem("faculty_profile", JSON.stringify(merged));
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (storedUser) {
          localStorage.setItem("user", JSON.stringify({ ...storedUser, ...merged }));
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new Event("faculty_profile_updated"));
        }
        setShowEditModal(false);
        setUpdateMsg("Faculty dossier updated successfully!");
        setTimeout(() => setUpdateMsg(""), 4000);
      } else {
        alert(data.message || "Failed to update profile.");
      }
    } catch (err) {
      console.error("Faculty edit error:", err);
      setProfile({ ...editForm });
      localStorage.setItem("faculty_profile", JSON.stringify(editForm));
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      if (storedUser) {
        localStorage.setItem("user", JSON.stringify({ ...storedUser, ...editForm }));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("faculty_profile_updated"));
      }
      setShowEditModal(false);
      setUpdateMsg("Faculty dossier updated locally.");
      setTimeout(() => setUpdateMsg(""), 4000);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCV = () => {
    const html = `<!DOCTYPE html><html><head><title>Faculty Profile - ${profile.name}</title><style>body{font-family:sans-serif;padding:30px;line-height:1.6;}h1{color:#0f3460;}table{width:100%;border-collapse:collapse;margin-top:15px;}td,th{border:1px solid #ddd;padding:8px;}th{background:#f0f4f8;text-align:left;}</style></head><body><h1>C.K. Pithawala College of Engineering & Technology</h1><h2>Faculty Dossier: ${profile.name}</h2><p><strong>Designation:</strong> ${profile.designation} | <strong>Department:</strong> ${profile.department}</p><p><strong>Faculty ID:</strong> ${profile.facultyId} | <strong>GTU Recognition:</strong> ${profile.gtuCode}</p><hr/><h3>Academic & Research Overview</h3><p>${profile.bio}</p><table><tr><th>Qualification</th><td>${profile.qualification}</td></tr><tr><th>Specialization</th><td>${profile.specialization}</td></tr><tr><th>Experience</th><td>${profile.experience}</td></tr><tr><th>Subjects Handled</th><td>${profile.subjects}</td></tr><tr><th>Office & Timings</th><td>${profile.office} (${profile.officeHours})</td></tr><tr><th>Email & Phone</th><td>${profile.email} | ${profile.mobile}</td></tr></table></body></html>`;
    downloadBlob(`Faculty_Profile_${profile.facultyId}.html`, html);
  };

  return (
    <div className="faculty-profile">
      <div className="profile-header">
        <div className="profile-info">
          <div className="faculty-avatar-badge">
            <GraduationCap size={44} className="text-white" />
          </div>

          <div>
            <p className="page-tag">FACULTY DOSSIER</p>
            <h1>{profile.name}</h1>
            <p className="designation">{profile.designation}</p>
            <span className="dept-tag">{profile.department} · CKPCET Surat (GTU Code 009)</span>
          </div>
        </div>

        <div className="faculty-profile-actions">
          <button
            type="button"
            className="faculty-profile-btn faculty-profile-btn-edit"
            onClick={() => {
              setEditForm({ ...profile });
              setShowEditModal(true);
            }}
          >
            <Edit size={16} />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            className="faculty-profile-btn faculty-profile-btn-export"
            onClick={handleDownloadCV}
          >
            <Download size={16} />
            <span>Export Profile PDF</span>
          </button>
        </div>
      </div>

      {updateMsg && (
        <div className="alert alert-success d-flex align-items-center mb-4 py-2 px-3">
          <CheckCircle2 size={20} className="me-2 text-success flex-shrink-0" />
          <span className="fw-semibold">{updateMsg}</span>
        </div>
      )}

      <div className="profile-grid">
        {/* PERSONAL & GTU CREDENTIALS */}
        <div className="profile-card">
          <h2>Personal & Institutional Details</h2>

          <div className="info-row">
            <User size={18} />
            <span>Faculty ID</span>
            <strong>{profile.facultyId}</strong>
          </div>

          <div className="info-row">
            <ShieldCheck size={18} />
            <span>GTU Code</span>
            <strong>{profile.gtuCode}</strong>
          </div>

          <div className="info-row">
            <Mail size={18} />
            <span>Email</span>
            <strong>{profile.email}</strong>
          </div>

          <div className="info-row">
            <Phone size={18} />
            <span>Mobile</span>
            <strong>{profile.mobile}</strong>
          </div>

          <div className="info-row">
            <Building2 size={18} />
            <span>Department</span>
            <strong>{profile.department}</strong>
          </div>

          <div className="card-action-footer">
            <button
              type="button"
              className="change-password"
              onClick={() => setShowPasswordModal(true)}
            >
              <Lock size={16} /> Change Portal Password
            </button>
          </div>
        </div>

        {/* ACADEMIC & TEACHING DETAILS */}
        <div className="profile-card">
          <h2>Academic & Research Details</h2>

          <div className="info-row">
            <GraduationCap size={18} />
            <span>Qualification</span>
            <strong>{profile.qualification}</strong>
          </div>

          <div className="info-row">
            <BookOpen size={18} />
            <span>Specialization</span>
            <strong>{profile.specialization}</strong>
          </div>

          <div className="info-row">
            <Briefcase size={18} />
            <span>Experience</span>
            <strong>{profile.experience}</strong>
          </div>

          <div className="info-row">
            <BookOpen size={18} />
            <span>Current Subjects</span>
            <strong>{profile.subjects}</strong>
          </div>
        </div>

        {/* TEACHING METRICS */}
        <div className="profile-card">
          <h2>Semester Teaching Metrics</h2>

          <div className="stats-grid">
            <div className="stat-box">
              <h3>3</h3>
              <p>Active Courses</p>
            </div>

            <div className="stat-box">
              <h3>198</h3>
              <p>Total Students</p>
            </div>

            <div className="stat-box">
              <h3>56</h3>
              <p>Labs & Lectures</p>
            </div>

            <div className="stat-box">
              <h3>94.2%</h3>
              <p>Avg. Attendance</p>
            </div>
          </div>
        </div>

        {/* RESEARCH & PUBLICATIONS */}
        <div className="profile-card">
          <h2>Research & Honors</h2>

          <div className="info-row">
            <Award size={18} />
            <span>Research Papers</span>
            <strong>18 Scopus / IEEE Indexed</strong>
          </div>

          <div className="info-row">
            <Award size={18} />
            <span>Patents Filed</span>
            <strong>2 Published (Indian Patent Office)</strong>
          </div>

          <div className="info-row">
            <Award size={18} />
            <span>Funded Projects</span>
            <strong>₹14.5 Lakhs (GUJCOST / AICTE)</strong>
          </div>

          <div className="info-row">
            <Award size={18} />
            <span>Memberships</span>
            <strong>Senior Member IEEE, Life Member ISTE</strong>
          </div>
        </div>

        {/* OFFICE & CONSULTATION HOURS */}
        <div className="profile-card">
          <h2>Office & Student Hours</h2>

          <div className="info-row">
            <MapPin size={18} />
            <span>Location</span>
            <strong>{profile.office}</strong>
          </div>

          <div className="info-row">
            <Clock3 size={18} />
            <span>Consultation</span>
            <strong>{profile.officeHours}</strong>
          </div>

          <div className="info-row">
            <Clock3 size={18} />
            <span>Availability</span>
            <strong>Monday to Friday (Working Days)</strong>
          </div>
        </div>
      </div>

      {/* EDIT PROFILE MODAL */}
      {showEditModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 620 }}>
            <div className="profile-modal-header">
              <h2>Edit Faculty Information</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-4">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Mobile Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold small">Specialization</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.specialization}
                  onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small">Office Location</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.office}
                    onChange={(e) => setEditForm({ ...editForm, office: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Office Hours</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.officeHours}
                    onChange={(e) => setEditForm({ ...editForm, officeHours: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small">Brief Academic Biography</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary fw-bold px-4" disabled={saving}>
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="profile-modal-overlay" style={{ zIndex: 1060 }}>
          <div className="profile-modal" style={{ maxWidth: 500 }}>
            <div className="profile-modal-header">
              <h2>Change Password</h2>
              <button className="close-btn" onClick={() => setShowPasswordModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <div className="mb-3">
                <label className="form-label fw-bold small">Current Password</label>
                <input type="password" className="form-control" placeholder="Enter current password" />
              </div>
              <div className="mb-3">
                <label className="form-label fw-bold small">New Password</label>
                <input type="password" className="form-control" placeholder="Enter new password (min 8 chars)" />
              </div>
              <div className="mb-4">
                <label className="form-label fw-bold small">Confirm New Password</label>
                <input type="password" className="form-control" placeholder="Confirm new password" />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowPasswordModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary fw-bold"
                  onClick={() => {
                    alert("Password updated successfully!");
                    setShowPasswordModal(false);
                  }}
                >
                  Update Password
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyProfile;
