import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  ShieldCheck,
  Bell,
  Database,
  Save,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import { downloadBlob } from "../../utils/downloadHelper";
import "./AdminSettings.css";

function clearSessionAndRedirect(navigate) {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("facultyProfile");
  localStorage.removeItem("studentProfile");
  localStorage.removeItem("userProfile");
  navigate("/login", { replace: true });
}

function AdminSettings() {
  const navigate = useNavigate();
  const restoreInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [statusBanner, setStatusBanner] = useState({ type: "", text: "" });

  const [settings, setSettings] = useState({
    academicSession: "",
    feeReminderEmailsEnabled: true,
    inquiryEmailsEnabled: true,
    updatedBy: "",
    updatedAt: null,
  });
  const [databasesInUse, setDatabasesInUse] = useState({
    postgresql: false,
    mongodb: false,
    sqlite: [],
  });
  const [selectedRestoreFile, setSelectedRestoreFile] = useState(null);

  const fetchSettings = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to load institutional settings.");
      }

      if (data.settings) setSettings(data.settings);
      if (data.databasesInUse) setDatabasesInUse(data.databasesInUse);
    } catch (err) {
      setError(err.message || "Failed to connect to settings server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSaveSettings = async (e) => {
    e?.preventDefault();
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    if (!String(settings.academicSession || "").trim()) {
      setStatusBanner({
        type: "error",
        text: "Academic session label cannot be empty.",
      });
      return;
    }

    setSaving(true);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          academicSession: settings.academicSession.trim(),
          feeReminderEmailsEnabled: settings.feeReminderEmailsEnabled,
          inquiryEmailsEnabled: settings.inquiryEmailsEnabled,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not save settings.");
      }

      if (data.settings) setSettings(data.settings);
      setStatusBanner({
        type: "success",
        text: data.message || "Institutional settings saved in database.",
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Error saving settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleBackupDatabase = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    setBackingUp(true);
    setStatusBanner({ type: "", text: "" });
    try {
      const res = await fetch(`${API_BASE_URL}/admin/backup`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success || !data.backup) {
        throw new Error(data.message || "Failed to generate database backup.");
      }

      const filename = `CKPCET_Full_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      downloadBlob(
        filename,
        JSON.stringify(data.backup, null, 2),
        "application/json;charset=utf-8"
      );

      setStatusBanner({
        type: "success",
        text: `Full secret-free backup downloaded (${filename}, SHA-256: ${data.backup.checksum.slice(0, 12)}...).`,
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Backup download failed.",
      });
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestoreDatabase = async () => {
    if (!selectedRestoreFile) {
      setStatusBanner({
        type: "error",
        text: "Please select a .json backup file first.",
      });
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      clearSessionAndRedirect(navigate);
      return;
    }

    const confirmed = window.confirm(
      `Restore data from "${selectedRestoreFile.name}"? The server will verify the SHA-256 checksum and upsert records transactionally without altering login credentials.`
    );
    if (!confirmed) return;

    setRestoring(true);
    setStatusBanner({ type: "", text: "" });
    try {
      const fileText = await selectedRestoreFile.text();
      let parsed = null;
      try {
        parsed = JSON.parse(fileText);
      } catch {
        throw new Error("Selected file is not valid JSON.");
      }

      const res = await fetch(`${API_BASE_URL}/admin/backup/restore`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });

      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(navigate);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Database restore failed.");
      }

      setSelectedRestoreFile(null);
      if (restoreInputRef.current) restoreInputRef.current.value = "";
      setStatusBanner({
        type: "success",
        text: data.message || "Database backup verified and restored.",
      });
      await fetchSettings();
    } catch (err) {
      setStatusBanner({
        type: "error",
        text: err.message || "Failed to restore backup.",
      });
    } finally {
      setRestoring(false);
    }
  };

  const handleLogout = () => {
    if (!window.confirm("Log out of the Administrator Portal?")) return;
    clearSessionAndRedirect(navigate);
  };

  return (
    <div className="aset-page">
      <div className="aset-header">
        <div>
          <p className="aset-kicker">SYSTEM ADMINISTRATION</p>
          <h1>Institutional Governance &amp; Backup</h1>
          <p className="aset-subtitle">
            Database-backed system preferences, mandatory security posture, and verified full backup/restore
          </p>
        </div>
        <div className="aset-header-actions">
          <button
            type="button"
            className="aset-btn aset-btn--danger"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
          <button
            type="button"
            className="aset-btn aset-btn--primary"
            onClick={handleSaveSettings}
            disabled={loading || saving}
          >
            <Save size={16} />
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div className={`aset-banner aset-banner--${statusBanner.type || "success"}`}>
          {statusBanner.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="aset-banner-close"
            aria-label="Close message"
            onClick={() => setStatusBanner({ type: "", text: "" })}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="aset-state">
          <div className="aset-spinner" />
          <p>Loading institutional configuration...</p>
        </div>
      ) : error ? (
        <div className="aset-state aset-state--error">
          <AlertCircle size={32} />
          <h2>Could not load Admin Settings</h2>
          <p>{error}</p>
          <button type="button" className="aset-btn aset-btn--primary" onClick={fetchSettings}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="aset-grid">
          {/* 1. Institutional Profile */}
          <section className="aset-card">
            <div className="aset-card-head">
              <div className="aset-icon-box aset-icon-box--blue">
                <Building2 size={22} />
              </div>
              <div>
                <h2>College &amp; Academic Session</h2>
                <p>Persisted institutional metadata</p>
              </div>
            </div>

            <div className="aset-field">
              <label htmlFor="aset-inst-name">Institution Name</label>
              <input
                id="aset-inst-name"
                type="text"
                value="C. K. Pithawala College of Engineering & Technology (GTU Code: 009)"
                readOnly
              />
            </div>

            <div className="aset-field">
              <label htmlFor="aset-session">Active Academic Session *</label>
              <input
                id="aset-session"
                type="text"
                value={settings.academicSession}
                onChange={(e) =>
                  setSettings({ ...settings, academicSession: e.target.value })
                }
                required
              />
            </div>

            <div className="aset-field">
              <label htmlFor="aset-theme">Portal Visual Theme</label>
              <input
                id="aset-theme"
                type="text"
                value="Official CKPCET Institutional Blue Theme"
                readOnly
              />
            </div>
          </section>

          {/* 2. Functional Email Controls */}
          <section className="aset-card">
            <div className="aset-card-head">
              <div className="aset-icon-box aset-icon-box--amber">
                <Bell size={22} />
              </div>
              <div>
                <h2>Automated Email Dispatch</h2>
                <p>Controls real backend mail workflows</p>
              </div>
            </div>

            <label className="aset-toggle-row" htmlFor="aset-fee-mail-toggle">
              <div>
                <strong>Fee Payment Reminder Emails</strong>
                <span>Allows Admin Fees to dispatch overdue reminder emails (24h cooldown per student)</span>
              </div>
              <input
                id="aset-fee-mail-toggle"
                type="checkbox"
                checked={Boolean(settings.feeReminderEmailsEnabled)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    feeReminderEmailsEnabled: e.target.checked,
                  })
                }
              />
            </label>

            <label className="aset-toggle-row" htmlFor="aset-inq-mail-toggle">
              <div>
                <strong>Contact Inquiry Alert Preference</strong>
                <span>Stores administrative preference for public contact desk email alerts</span>
              </div>
              <input
                id="aset-inq-mail-toggle"
                type="checkbox"
                checked={Boolean(settings.inquiryEmailsEnabled)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    inquiryEmailsEnabled: e.target.checked,
                  })
                }
              />
            </label>

            <div className="aset-meta-note">
              {settings.updatedAt
                ? `Last saved by ${settings.updatedBy || "Administrator"} on ${new Date(
                    settings.updatedAt
                  ).toLocaleString("en-IN")}`
                : "Not modified yet"}
            </div>
          </section>

          {/* 3. Enforced Authentication & Database Architecture */}
          <section className="aset-card">
            <div className="aset-card-head">
              <div className="aset-icon-box aset-icon-box--green">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h2>Authentication &amp; Active Storage</h2>
                <p>Always-on security policies (cannot be disabled)</p>
              </div>
            </div>

            <ul className="aset-policy-list">
              <li>
                <strong>OTP Verification &amp; CAPTCHA:</strong> Mandatory server-side verification for
                all portal logins and password resets.
              </li>
              <li>
                <strong>Password Storage:</strong> Salted <code>scrypt</code> hashing in{" "}
                <code>auth_security.sqlite</code>.
              </li>
              <li>
                <strong>Active Databases:</strong>{" "}
                PostgreSQL ({databasesInUse.postgresql ? "Connected" : "Offline"}), MongoDB (
                {databasesInUse.mongodb ? "Connected" : "Offline"}), and SQLite (
                {Array.isArray(databasesInUse.sqlite) ? databasesInUse.sqlite.length : 0} stores).
              </li>
            </ul>
          </section>

          {/* 4. Complete Secret-Free Database Backup & Restore */}
          <section className="aset-card aset-card--wide">
            <div className="aset-card-head">
              <div className="aset-icon-box aset-icon-box--indigo">
                <Database size={22} />
              </div>
              <div>
                <h2>Full Polyglot Database Backup &amp; Restore</h2>
                <p>
                  Exports PostgreSQL, MongoDB, and SQLite operational data with SHA-256 verification
                </p>
              </div>
            </div>

            <div className="aset-backup-actions">
              <div className="aset-backup-box">
                <h3>1. Download Verified Snapshot</h3>
                <p>
                  Includes departments, faculty, students, courses, attendance, marks, results,
                  fees, library, placements, notices, assignments, and public updates. Passwords,
                  OTP/reset hashes, CAPTCHAs, and <code>.env</code> keys are strictly excluded.
                </p>
                <button
                  type="button"
                  className="aset-btn aset-btn--primary"
                  onClick={handleBackupDatabase}
                  disabled={backingUp}
                >
                  <Download size={16} />
                  <span>{backingUp ? "Exporting Backup..." : "Download Database Backup (.json)"}</span>
                </button>
              </div>

              <div className="aset-backup-box">
                <h3>2. Restore from Snapshot File</h3>
                <p>
                  Select a previously downloaded <code>ckpcet-polyglot-backup-v1</code> JSON file.
                  The server validates the SHA-256 checksum and upserts records transactionally.
                </p>
                <div className="aset-restore-row">
                  <input
                    ref={restoreInputRef}
                    type="file"
                    accept=".json,application/json"
                    aria-label="Select backup JSON file"
                    onChange={(e) => setSelectedRestoreFile(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    className="aset-btn aset-btn--outline"
                    onClick={handleRestoreDatabase}
                    disabled={restoring || !selectedRestoreFile}
                  >
                    <Upload size={16} />
                    <span>{restoring ? "Restoring..." : "Verify & Restore"}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="aset-restore-guide">
              <strong>Manual CLI / Cold Restore Steps (if database server must be rebuilt):</strong>
              <ol>
                <li>
                  Ensure <code>POSTGRES_URI</code>, <code>MONGODB_URI</code>, and{" "}
                  <code>GEMINI_API_KEY</code> are restored in <code>server/.env</code>.
                </li>
                <li>
                  For credentials and logins, copy <code>server/db/auth_security.sqlite</code> and
                  PostgreSQL <code>users</code> separately using encrypted storage (<code>pg_dump</code>).
                </li>
                <li>
                  Start the backend (<code>node server.js</code>), log into Admin Settings, upload
                  the downloaded <code>.json</code> snapshot above, and verify row restoration.
                </li>
              </ol>
            </div>
          </section>
        </form>
      )}
    </div>
  );
}

export default AdminSettings;
