import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaKey,
  FaCheckCircle,
  FaRedoAlt,
  FaArrowLeft,
  FaIdCard,
} from "react-icons/fa";
import "./LoginForm.css";

import { API_BASE_URL as API_BASE } from "../../services/api";

const ROLE_CONFIG = {
  student: {
    label: "Student Email or Enrollment",
    placeholder: "student@example.com or enrollment number",
    autoComplete: "username",
  },
  faculty: {
    label: "Faculty Email or Employee ID",
    placeholder: "faculty@ckpcet.ac.in or employee ID",
    autoComplete: "username",
  },
  admin: {
    label: "Admin Email or ID",
    placeholder: "admin@ckpcet.ac.in or admin ID",
    autoComplete: "username",
  },
};

function LoginForm() {
  const location = useLocation();
  const navigate = useNavigate();

  const defaultRole = location.state?.portal || "student";
  const [role, setRole] = useState(defaultRole);

  // Form fields
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaData, setCaptchaData] = useState({ id: "", svg: "" });
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  // Two-Factor OTP State
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpTimer, setOtpTimer] = useState(60);
  const [matchedUser, setMatchedUser] = useState(null);
  const [resendToken, setResendToken] = useState("");

  // Field-level and form-level messages
  const [fieldErrors, setFieldErrors] = useState({
    identifier: "",
    password: "",
    captcha: "",
    otp: "",
  });
  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Refs for focus management on invalid submission
  const identifierRef = useRef(null);
  const passwordRef = useRef(null);
  const captchaRef = useRef(null);
  const otpRef = useRef(null);

  const fetchServerCaptcha = async () => {
    setCaptchaLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/captcha`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success && data.captchaId && data.svg) {
        setCaptchaData({ id: data.captchaId, svg: data.svg });
        setCaptchaInput("");
      }
    } catch {
      setCaptchaData({ id: "", svg: "" });
    } finally {
      setCaptchaLoading(false);
    }
  };

  useEffect(() => {
    fetchServerCaptcha();
  }, []);

  useEffect(() => {
    let interval = null;
    if (isOtpStep && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOtpStep, otpTimer]);

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    if (formError) setFormError("");
  };

  const validateSingleField = (field, value) => {
    const trimmed = String(value || "").trim();
    if (field === "identifier" && !trimmed) {
      return `Please enter your ${role === "student" ? "email or enrollment number" : "email or ID"}.`;
    }
    if (field === "password" && !trimmed) {
      return "Please enter your password.";
    }
    if (field === "captcha") {
      if (!trimmed) return "Please enter the 5-character CAPTCHA code.";
      if (trimmed.length < 5) return "CAPTCHA code must be 5 characters.";
    }
    if (field === "otp") {
      if (!trimmed) return "Please enter the 6-digit OTP code.";
      if (trimmed.length < 6) return "OTP must be 6 digits.";
    }
    return "";
  };

  const handleFieldBlur = (field, value) => {
    const msg = validateSingleField(field, value);
    if (msg) {
      setFieldErrors((prev) => ({ ...prev, [field]: msg }));
    }
  };

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setFieldErrors({ identifier: "", password: "", captcha: "", otp: "" });
    setFormError("");
    setSuccessMsg("");
  };

  const handleInitialSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setFormError("");
    setSuccessMsg("");

    const nextErrors = {
      identifier: validateSingleField("identifier", identifier),
      password: validateSingleField("password", password),
      captcha: validateSingleField("captcha", captchaInput),
      otp: "",
    };

    if (nextErrors.identifier || nextErrors.password || nextErrors.captcha) {
      setFieldErrors(nextErrors);
      if (nextErrors.identifier) identifierRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      else if (nextErrors.captcha) captchaRef.current?.focus();
      return;
    }

    if (!captchaData.id) {
      setFieldErrors((prev) => ({
        ...prev,
        captcha: "Security CAPTCHA unavailable. Refreshing...",
      }));
      fetchServerCaptcha();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: password.trim(),
          role,
          captchaId: captchaData.id,
          captchaInput: captchaInput.trim().toUpperCase(),
        }),
      });

      const data = await response.json();

      if (data.success) {
        setMatchedUser({
          name: data.name,
          email: data.email,
          role: data.role,
          enrollment: data.enrollment,
          redirect: `/${data.role}/dashboard`,
        });
        setResendToken(data.resendToken || "");
        setOtpTimer(60);
        setEnteredOtp("");
        setFieldErrors({ identifier: "", password: "", captcha: "", otp: "" });
        setIsOtpStep(true);
        setSuccessMsg(
          data.message ||
            `A 6-digit verification code has been dispatched to ${data.email}`
        );
      } else {
        const targetField = data.field;
        if (targetField && ["identifier", "password", "captcha"].includes(targetField)) {
          setFieldErrors((prev) => ({
            ...prev,
            [targetField]: data.message || "Invalid entry.",
          }));
          if (targetField === "identifier") identifierRef.current?.focus();
          else if (targetField === "password") passwordRef.current?.focus();
          else if (targetField === "captcha") captchaRef.current?.focus();
        } else {
          setFormError(data.message || "Invalid login credentials.");
        }
        // Always refresh server CAPTCHA after a failed attempt
        fetchServerCaptcha();
      }
    } catch {
      setFormError(
        "Unable to connect to the authentication server. Please verify the backend is running."
      );
      fetchServerCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (loading || otpTimer > 0) return;
    setFormError("");
    setFieldErrors((prev) => ({ ...prev, otp: "" }));
    setSuccessMsg("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resendToken }),
      });
      const data = await response.json();
      if (data.success) {
        setOtpTimer(60);
        setSuccessMsg(`New OTP sent to: ${data.email}`);
      } else {
        setFormError(data.message || "Unable to resend OTP. Please sign in again.");
      }
    } catch {
      setFormError("Unable to reach server to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setFormError("");
    const otpErr = validateSingleField("otp", enteredOtp);
    if (otpErr) {
      setFieldErrors((prev) => ({ ...prev, otp: otpErr }));
      otpRef.current?.focus();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: matchedUser?.email || identifier.trim(),
          otpCode: enteredOtp.trim(),
        }),
      });

      const data = await response.json();

      if (data.success && data.token) {
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("authRole", data.user.role);
        localStorage.setItem("authToken", data.token);
        navigate(data.user.redirect || `/${data.user.role}/dashboard`);
        return;
      }

      setFieldErrors((prev) => ({
        ...prev,
        otp: data.message || "Invalid or expired OTP code.",
      }));
      otpRef.current?.focus();
    } catch {
      setFormError("Unable to verify OTP with server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const roleMeta = ROLE_CONFIG[role] || ROLE_CONFIG.student;
  const captchaImgSrc = captchaData.svg
    ? `data:image/svg+xml;utf8,${encodeURIComponent(captchaData.svg)}`
    : "";

  return (
    <div className="login-card-container">
      <div className="login-card">
        <div className="login-top-nav">
          <Link to="/" className="back-home-link">
            <FaArrowLeft aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="login-header">
          <h2 className="login-title">CKPCET Digital Portal</h2>
          <p className="login-subtitle">
            {isOtpStep
              ? "Two-Factor Email OTP Verification"
              : "Academic & Campus Sign-In"}
          </p>
        </div>

        {/* Role Selector */}
        {!isOtpStep && (
          <div className="role-selector-group" role="tablist" aria-label="Portal Role">
            <button
              type="button"
              role="tab"
              aria-selected={role === "student"}
              className={`role-tab-btn ${role === "student" ? "active" : ""}`}
              onClick={() => handleRoleSwitch("student")}
            >
              Student
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === "faculty"}
              className={`role-tab-btn ${role === "faculty" ? "active" : ""}`}
              onClick={() => handleRoleSwitch("faculty")}
            >
              Faculty
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === "admin"}
              className={`role-tab-btn ${role === "admin" ? "active" : ""}`}
              onClick={() => handleRoleSwitch("admin")}
            >
              Admin
            </button>
          </div>
        )}

        {formError && (
          <div className="login-alert login-alert--error" role="alert">
            {formError}
          </div>
        )}
        {successMsg && (
          <div className="login-alert login-alert--success" role="status">
            {successMsg}
          </div>
        )}

        {!isOtpStep ? (
          <form onSubmit={handleInitialSubmit} noValidate>
            {/* Email / ID */}
            <div className="field-group">
              <label className="form-label" htmlFor="login-identifier">
                {roleMeta.label}
              </label>
              <div
                className={`input-group ${
                  fieldErrors.identifier ? "has-error" : ""
                }`}
              >
                <span className="input-group-text" aria-hidden="true">
                  {role === "student" ? <FaEnvelope /> : <FaIdCard />}
                </span>
                <input
                  ref={identifierRef}
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  className="form-control"
                  placeholder={roleMeta.placeholder}
                  autoComplete={roleMeta.autoComplete}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={identifier}
                  aria-invalid={fieldErrors.identifier ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.identifier ? "identifier-error" : undefined
                  }
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    clearFieldError("identifier");
                  }}
                  onBlur={() => handleFieldBlur("identifier", identifier)}
                  required
                />
              </div>
              {fieldErrors.identifier && (
                <p id="identifier-error" className="field-error-msg">
                  {fieldErrors.identifier}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="field-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div
                className={`input-group ${
                  fieldErrors.password ? "has-error" : ""
                }`}
              >
                <span className="input-group-text" aria-hidden="true">
                  <FaLock />
                </span>
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  aria-invalid={fieldErrors.password ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.password ? "password-error" : undefined
                  }
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  onBlur={() => handleFieldBlur("password", password)}
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className="field-error-msg">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Server-Generated CAPTCHA */}
            <div className="field-group">
              <label className="form-label" htmlFor="login-captcha">
                Security CAPTCHA
              </label>
              <div className="captcha-container">
                <div className="captcha-box">
                  {captchaImgSrc ? (
                    <img
                      src={captchaImgSrc}
                      alt="Security CAPTCHA code"
                      className="captcha-svg-img"
                    />
                  ) : (
                    <span className="captcha-fallback-text">
                      {captchaLoading ? "Loading..." : "Offline"}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary refresh-captcha-btn"
                  onClick={fetchServerCaptcha}
                  disabled={captchaLoading}
                  title="Refresh CAPTCHA"
                  aria-label="Refresh CAPTCHA"
                >
                  <FaRedoAlt className={captchaLoading ? "spin-icon" : ""} />
                </button>
              </div>
              <input
                ref={captchaRef}
                id="login-captcha"
                name="captcha"
                type="text"
                className={`form-control mt-2 ${
                  fieldErrors.captcha ? "is-invalid-input" : ""
                }`}
                placeholder="Enter the 5 characters above"
                maxLength={5}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={captchaInput}
                aria-invalid={fieldErrors.captcha ? "true" : "false"}
                aria-describedby={
                  fieldErrors.captcha ? "captcha-error" : undefined
                }
                onChange={(e) => {
                  setCaptchaInput(e.target.value.toUpperCase());
                  clearFieldError("captcha");
                }}
                onBlur={() => handleFieldBlur("captcha", captchaInput)}
                required
              />
              {fieldErrors.captcha && (
                <p id="captcha-error" className="field-error-msg">
                  {fieldErrors.captcha}
                </p>
              )}
            </div>

            <div className="login-options-row">
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="rememberCheck"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label className="form-check-label" htmlFor="rememberCheck">
                  Remember Me
                </label>
              </div>
              <Link to="/forgot-password" className="forgot-link">
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              className="login-btn"
              disabled={loading}
              aria-busy={loading}
            >
              {loading && <span className="btn-spinner" aria-hidden="true" />}
              <span>{loading ? "Sending OTP..." : "Sign In & Send OTP"}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="otp-step-form" noValidate>
            <div className="otp-info-card">
              <div className="otp-badge-icon" aria-hidden="true">
                <FaShieldAlt size={18} />
              </div>
              <div>
                <h6 className="m-0 fw-bold">2FA Email Verification</h6>
                <p className="small m-0">
                  A 6-digit OTP code has been sent to{" "}
                  <strong>{matchedUser?.email}</strong>
                </p>
              </div>
            </div>

            <div className="field-group">
              <label className="form-label" htmlFor="login-otp">
                6-Digit OTP Code
              </label>
              <div
                className={`input-group ${fieldErrors.otp ? "has-error" : ""}`}
              >
                <span className="input-group-text" aria-hidden="true">
                  <FaKey />
                </span>
                <input
                  ref={otpRef}
                  id="login-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  className="form-control otp-input"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  autoComplete="one-time-code"
                  value={enteredOtp}
                  aria-invalid={fieldErrors.otp ? "true" : "false"}
                  aria-describedby={fieldErrors.otp ? "otp-error" : undefined}
                  onChange={(e) => {
                    setEnteredOtp(e.target.value.replace(/\D/g, ""));
                    clearFieldError("otp");
                  }}
                  autoFocus
                  required
                />
              </div>
              {fieldErrors.otp && (
                <p id="otp-error" className="field-error-msg">
                  {fieldErrors.otp}
                </p>
              )}
            </div>

            <div className="login-options-row">
              <button
                type="button"
                className="btn btn-link text-decoration-none p-0 back-btn"
                onClick={() => {
                  setIsOtpStep(false);
                  setFormError("");
                  setSuccessMsg("");
                  setFieldErrors({ identifier: "", password: "", captcha: "", otp: "" });
                  fetchServerCaptcha();
                }}
              >
                <FaArrowLeft className="me-1" /> Back to Sign In
              </button>

              <div>
                {otpTimer > 0 ? (
                  <span className="text-muted small">
                    Resend in {otpTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-link text-primary p-0 small text-decoration-none fw-bold"
                    onClick={handleResendOtp}
                    disabled={loading}
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="login-btn"
              disabled={loading}
              aria-busy={loading}
            >
              {loading ? (
                <span className="btn-spinner" aria-hidden="true" />
              ) : (
                <FaCheckCircle className="me-2" aria-hidden="true" />
              )}
              <span>
                {loading
                  ? "Verifying OTP..."
                  : `Verify OTP & Open ${role.toUpperCase()} Portal`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default LoginForm;
