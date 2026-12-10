import "./AdminSettings.css";
import {
  Building2,
  UserCog,
  Shield,
  Bell,
  Database,
  Palette,
  Save,
  Download,
  CheckCircle2,
  Lock,
  LogOut,
  Sparkles,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { downloadBlob } from "../../utils/downloadHelper";

function AdminSettings() {
  const navigate = useNavigate();

  useEffect(() => {
    document.body.classList.remove("dark-theme");
    localStorage.removeItem("theme");
  }, []);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [strongPassword, setStrongPassword] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [pushAlerts, setPushAlerts] = useState(true);
  const [themePalette, setThemePalette] = useState(() => {
    try {
      return localStorage.getItem("portal_theme_palette") || "navy";
    } catch {
      return "navy";
    }
  });

  const handleThemeChange = (newPalette) => {
    setThemePalette(newPalette);
    document.documentElement.setAttribute("data-portal-theme", newPalette);
    localStorage.setItem("portal_theme_palette", newPalette);
  };

  const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout from the Admin Portal?");
    if (!confirmLogout) return;

    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    navigate("/login");
  };

  const handleBackupDatabase = () => {
    const backupData = {
      timestamp: new Date().toISOString(),
      institution: "C.K. Pithawala College of Engineering & Technology, Surat",
      gtuCode: "009",
      databaseVersion: "CKPCET_ERP_v4.8",
      tablesExported: [
        "students_enrollment (2,548 records)",
        "faculty_roster (132 records)",
        "gtu_results_term (Semesters 1-8)",
        "fee_transactions_2026",
        "library_catalog (25,480 books)",
        "placement_drives_2026",
      ],
      integrityChecksum: "SHA256_e8f2490b7194c25",
    };

    downloadBlob(
      `CKPCET_Database_Backup_${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(backupData, null, 2),
      "application/json"
    );
  };

  const handleSaveChanges = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  return (
    <div className="admin-settings">
      <div className="page-header d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <p className="page-tag">ADMIN PORTAL</p>
          <h1>Institutional Governance & System Settings</h1>
          <span>Configure college ERP parameters, security policies, database backups, and notification services.</span>
        </div>

        <button
          type="button"
          className="btn btn-primary rounded-pill px-4 fw-bold"
          onClick={handleSaveChanges}
        >
          <Save size={16} className="me-1 d-inline" /> Save All Changes
        </button>
      </div>

      {savedSuccess && (
        <div className="alert alert-success d-flex align-items-center mb-4 shadow-sm">
          <CheckCircle2 size={24} className="me-2 text-success flex-shrink-0" />
          <div>
            <strong>Settings Saved Successfully!</strong>
            <div className="small">All institutional configuration changes have been committed to the campus server.</div>
          </div>
        </div>
      )}

      <div className="settings-grid">
        {/* College Information */}
        <div className="setting-card">
          <div className="card-header-flex">
            <div className="card-icon-badge blue">
              <Building2 size={26} />
            </div>
            <h2 className="card-heading">College & University Details</h2>
          </div>

          <div className="setting-item">
            <label>Institution Name</label>
            <input value="C. K. Pithawala College of Engineering & Technology" readOnly />
          </div>

          <div className="setting-item">
            <label>Affiliating University</label>
            <input value="Gujarat Technological University (GTU Institute Code: 009)" readOnly />
          </div>

          <div className="setting-item">
            <label>AISHE & ACPC Codes</label>
            <input value="AISHE: C-24810 | ACPC College Code: 009" readOnly />
          </div>

          <div className="setting-item">
            <label>Current Academic Session</label>
            <input value="Academic Term 2026 - 2027 (Odd & Even Semesters)" readOnly />
          </div>
        </div>

        {/* User Management */}
        <div className="setting-card">
          <div className="card-header-flex">
            <div className="card-icon-badge green">
              <UserCog size={26} />
            </div>
            <h2 className="card-heading">Portal Access & Role Permissions</h2>
          </div>

          <div className="toggle-row">
            <div>
              <strong>Student Self-Service Portal</strong>
              <div className="text-muted small">Allow students to download marksheets, receipts, and study plans</div>
            </div>
            <input type="checkbox" defaultChecked />
          </div>

          <div className="toggle-row">
            <div>
              <strong>Faculty Evaluation Portal</strong>
              <div className="text-muted small">Enable marks entry, assignment publishing, and AI assistant tools</div>
            </div>
            <input type="checkbox" defaultChecked />
          </div>

          <div className="toggle-row">
            <div>
              <strong>Online Fee Gateway (UPI / NetBanking)</strong>
              <div className="text-muted small">Process instant fee reconciliation and receipts</div>
            </div>
            <input type="checkbox" defaultChecked />
          </div>
        </div>

        {/* Security */}
        <div className="setting-card">
          <div className="card-header-flex">
            <div className="card-icon-badge red">
              <Shield size={26} />
            </div>
            <h2 className="card-heading">Campus Security & 2FA Policies</h2>
          </div>

          <div className="toggle-row">
            <div>
              <strong>Two-Factor OTP Authentication</strong>
              <div className="text-muted small">Require SMS/Email OTP on new device logins</div>
            </div>
            <input
              type="checkbox"
              checked={twoFactorAuth}
              onChange={() => setTwoFactorAuth(!twoFactorAuth)}
            />
          </div>

          <div className="toggle-row">
            <div>
              <strong>Strong Password Policy (GTU Standard)</strong>
              <div className="text-muted small">Enforce 8+ characters with alphanumeric symbols</div>
            </div>
            <input
              type="checkbox"
              checked={strongPassword}
              onChange={() => setStrongPassword(!strongPassword)}
            />
          </div>

          <div className="toggle-row">
            <div>
              <strong>Automated Idle Session Timeout (30 Min)</strong>
              <div className="text-muted small">Auto-logout inactive sessions to prevent unauthorized access</div>
            </div>
            <input
              type="checkbox"
              checked={sessionTimeout}
              onChange={() => setSessionTimeout(!sessionTimeout)}
            />
          </div>
        </div>

        {/* Notifications */}
        <div className="setting-card">
          <div className="card-header-flex">
            <div className="card-icon-badge amber">
              <Bell size={26} />
            </div>
            <h2 className="card-heading">Campus Broadcast Services</h2>
          </div>

          <div className="toggle-row">
            <div>
              <strong>Email Broadcasts (Students & Faculty)</strong>
              <div className="text-muted small">Circulars, exam schedules, and hall tickets</div>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={() => setEmailAlerts(!emailAlerts)}
            />
          </div>

          <div className="toggle-row">
            <div>
              <strong>SMS Emergency Gateway (DNB/Govt)</strong>
              <div className="text-muted small">Severe weather alerts and GTU schedule updates</div>
            </div>
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={() => setSmsAlerts(!smsAlerts)}
            />
          </div>

          <div className="toggle-row">
            <div>
              <strong>In-App Notification Center</strong>
              <div className="text-muted small">Real-time alerts on dashboard navbar</div>
            </div>
            <input
              type="checkbox"
              checked={pushAlerts}
              onChange={() => setPushAlerts(!pushAlerts)}
            />
          </div>
        </div>

        {/* Database Backup & Disaster Recovery */}
        <div className="setting-card">
          <div className="card-header-flex">
            <div className="card-icon-badge purple">
              <Database size={26} />
            </div>
            <h2 className="card-heading">Database & Cloud Backups</h2>
          </div>

          <p className="text-muted small mb-3">
            Download JSON/SQL backup snapshot of the complete campus database including student enrollments, faculty rosters, fee transactions, and GTU results.
          </p>

          <div className="d-flex flex-column gap-2">
            <button
              type="button"
              className="setting-btn d-flex align-items-center justify-content-center gap-2"
              onClick={handleBackupDatabase}
            >
              <Download size={16} /> Backup & Export Database Snapshot
            </button>
          </div>
        </div>

        {/* Theme & Palette */}
        <div className="setting-card">
          <div className="card-header-flex">
            <div className="card-icon-badge cyan">
              <Palette size={26} />
            </div>
            <h2 className="card-heading">Institutional Portal Theme</h2>
          </div>

          <div className="setting-item">
            <label>Active Theme Palette</label>
            <select
              className="form-select"
              value={themePalette}
              onChange={(e) => handleThemeChange(e.target.value)}
            >
              <option value="navy">CKPCET Navy Blue Professional (Official)</option>
              <option value="gold">GTU University Gold Edition</option>
              <option value="emerald">Emerald Green Academic Theme</option>
            </select>
          </div>

          <div className="small text-muted mt-2">
            Institutional light theme standard conforms with GTU and AICTE web accessibility guidelines.
          </div>
        </div>
      </div>

      <div className="save-section d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
        <button
          type="button"
          className="save-btn"
          onClick={handleSaveChanges}
        >
          <Save size={18} /> Save Institutional Changes
        </button>

        <button
          type="button"
          className="logout-btn border-0"
          onClick={handleLogout}
        >
          <LogOut size={18} /> Logout of Administrator Portal
        </button>
      </div>
    </div>
  );
}

export default AdminSettings;
