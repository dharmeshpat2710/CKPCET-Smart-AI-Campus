import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import logo from "../../assets/images/logo.png";
import heroImage from "../../assets/images/hero.jpg";
import {
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaLock,
  FaCheckCircle,
  FaArrowLeft,
  FaCheck,
  FaTimes,
} from "react-icons/fa";
import "./ForgotPassword.css";

import { API_BASE_URL as API_BASE } from "../../services/api";

const STEPS = [
  { num: 1, label: "Email" },
  { num: 2, label: "OTP" },
  { num: 3, label: "Password" },
  { num: 4, label: "Done" },
];

function maskEmail(rawEmail) {
  const clean = String(rawEmail || "").trim();
  const atIndex = clean.indexOf("@");
  if (atIndex <= 0) return clean;
  const local = clean.slice(0, atIndex);
  const domain = clean.slice(atIndex);
  const visible = local.length <= 1 ? local : local.slice(0, 2);
  return `${visible}****${domain}`;
}

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [timer, setTimer] = useState(60);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const inputRefs = useRef([]);
  const emailInputRef = useRef(null);
  const newPasswordRef = useRef(null);

  useEffect(() => {
    if (step !== 2 || timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [step, timer]);

  // Password complexity rules
  const hasMinLength = newPassword.length >= 8;
  const hasLetter = /[A-Za-z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const allPasswordRulesMet = hasMinLength && hasLetter && hasNumber;
  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && newPassword === confirmPassword;

  // Step 1 & Resend: Send OTP to Email
  const requestResetOtp = async ({ isResend = false } = {}) => {
    if (loading) return;
    if (isResend && timer > 0) return;

    setErrorMsg("");
    setSuccessMsg("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      emailInputRef.current?.focus();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setStep(2);
        setTimer(60);
        setOtp(["", "", "", "", "", ""]);
        setResetToken("");
        setSuccessMsg(
          data.message ||
            "If an account exists for this email address, a 6-digit password reset code has been sent."
        );
        setTimeout(() => inputRefs.current[0]?.focus(), 50);
      } else {
        if (data.retryAfterSeconds && step === 2) {
          setTimer(data.retryAfterSeconds);
        }
        setErrorMsg(
          data.message || "Unable to send reset code. Please try again later."
        );
      }
    } catch {
      setErrorMsg(
        "Unable to connect to the authentication server. Please verify the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = (e) => {
    e.preventDefault();
    requestResetOtp({ isResend: false });
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (loading) return;

    setErrorMsg("");
    setSuccessMsg("");

    const enteredOTP = otp.join("").trim();
    if (!/^\d{6}$/.test(enteredOTP)) {
      setErrorMsg("Please enter the complete 6-digit OTP code.");
      const firstEmpty = otp.findIndex((d) => !d);
      inputRefs.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otpCode: enteredOTP,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success && data.resetToken) {
        setResetToken(data.resetToken);
        setStep(3);
        setNewPassword("");
        setConfirmPassword("");
        setSuccessMsg("OTP verified. Please choose a strong new password.");
        setTimeout(() => newPasswordRef.current?.focus(), 50);
      } else {
        setErrorMsg(
          data.message || "Invalid or expired OTP code. Please try again."
        );
      }
    } catch {
      setErrorMsg("Unable to verify OTP with server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set New Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;

    setErrorMsg("");
    setSuccessMsg("");

    if (!resetToken) {
      setErrorMsg("OTP verification is required before resetting your password.");
      setStep(2);
      return;
    }

    if (!allPasswordRulesMet) {
      setErrorMsg(
        "Password must be at least 8 characters and include at least one letter and one number."
      );
      newPasswordRef.current?.focus();
      return;
    }

    if (!passwordsMatch) {
      setErrorMsg("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          newPassword,
          resetToken,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setResetToken("");
        setStep(4);
      } else {
        setErrorMsg(data.message || "Failed to update password.");
      }
    } catch {
      setErrorMsg("Unable to reset password with server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // OTP Box Handlers: paste, auto-advance, backspace, arrows
  const handleOTPChange = (value, index) => {
    const digitsOnly = value.replace(/\D/g, "");
    if (!digitsOnly) {
      const next = [...otp];
      next[index] = "";
      setOtp(next);
      return;
    }

    const next = [...otp];
    if (digitsOnly.length > 1) {
      // Handle autofill or multi-char paste directly into input onChange
      const chars = digitsOnly.slice(0, 6).split("");
      chars.forEach((ch, offset) => {
        if (index + offset < 6) {
          next[index + offset] = ch;
        }
      });
      setOtp(next);
      const focusIdx = Math.min(index + chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    next[index] = digitsOnly;
    setOtp(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOTPPaste = (e, index) => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "");
    if (!pasted) return;

    const next = [...otp];
    const startIdx = pasted.length >= 6 ? 0 : index;
    const chars = pasted.slice(0, 6 - startIdx).split("");
    chars.forEach((ch, offset) => {
      next[startIdx + offset] = ch;
    });
    setOtp(next);

    const lastIdx = Math.min(startIdx + chars.length - 1, 5);
    const nextEmpty = next.findIndex((d, idx) => idx > lastIdx && !d);
    const focusTarget = nextEmpty !== -1 ? nextEmpty : Math.min(startIdx + chars.length, 5);
    inputRefs.current[focusTarget]?.focus();
  };

  const handleOTPKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (otp[index]) {
        const next = [...otp];
        next[index] = "";
        setOtp(next);
        e.preventDefault();
      } else if (index > 0) {
        const next = [...otp];
        next[index - 1] = "";
        setOtp(next);
        inputRefs.current[index - 1]?.focus();
        e.preventDefault();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const maskedUserEmail = maskEmail(email);

  return (
    <div className="forgot-page">
      {/* LEFT PANEL (Desktop) */}
      <div
        className="forgot-left"
        style={{
          backgroundImage: `linear-gradient(rgba(8,22,52,.78), rgba(8,22,52,.82)), url(${heroImage})`,
        }}
      >
        <div className="forgot-overlay-content">
          <div className="forgot-logo-circle">
            <img src={logo} alt="CKPCET Logo" className="forgot-left-logo" />
          </div>
          <h1>Reset Password</h1>
          <h3>C. K. Pithawala College of Engineering &amp; Technology</h3>
          <p>
            Official Account Recovery · GTU Institute Code: 009
          </p>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="forgot-right">
        {/* Mobile Compact Header */}
        <div className="forgot-mobile-header">
          <div className="forgot-mobile-logo-circle">
            <img src={logo} alt="CKPCET Logo" className="forgot-mobile-logo" />
          </div>
          <div className="forgot-mobile-brand">
            <strong>C. K. Pithawala College</strong>
            <span>Account Recovery · CKPCET Portal</span>
          </div>
        </div>

        <div className="forgot-card">
          <div className="forgot-top-nav">
            <Link to="/login" className="back-login-link">
              <FaArrowLeft aria-hidden="true" />
              <span>Back to Login</span>
            </Link>
          </div>

          {/* Labeled 4-Step Progress Bar */}
          <nav className="progress-steps-nav" aria-label="Password reset steps">
            <ol className="progress-steps-list">
              {STEPS.map((s) => {
                const isCompleted = step > s.num || (step === 4 && s.num === 4);
                const isActive = step === s.num;
                return (
                  <li
                    key={s.num}
                    className={`progress-step-item ${
                      isCompleted ? "completed" : ""
                    } ${isActive ? "active" : ""}`}
                    aria-current={isActive ? "step" : undefined}
                  >
                    <span className="progress-step-dot">
                      {isCompleted && step !== s.num ? (
                        <FaCheck size={10} aria-hidden="true" />
                      ) : (
                        s.num
                      )}
                    </span>
                    <span className="progress-step-label">{s.label}</span>
                  </li>
                );
              })}
            </ol>
          </nav>

          {errorMsg && (
            <div className="forgot-alert forgot-alert--error" role="alert">
              {errorMsg}
            </div>
          )}
          {successMsg && step !== 4 && (
            <div className="forgot-alert forgot-alert--success" role="status">
              {successMsg}
            </div>
          )}

          {/* ================= STEP 1: Email ================= */}
          {step === 1 && (
            <form onSubmit={handleSendOTP} noValidate>
              <h2>Forgot Password</h2>
              <p className="forgot-desc">
                Enter your registered email address to receive a 6-digit reset OTP.
              </p>

              <div className="forgot-field-group">
                <label htmlFor="reset-email">Registered Email Address</label>
                <div className="input-group">
                  <span className="input-group-text" aria-hidden="true">
                    <FaEnvelope />
                  </span>
                  <input
                    ref={emailInputRef}
                    id="reset-email"
                    name="email"
                    type="email"
                    className="form-control"
                    placeholder="student@example.com"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="forgot-btn"
                disabled={loading}
                aria-busy={loading}
              >
                {loading && <span className="btn-spinner" aria-hidden="true" />}
                <span>{loading ? "Sending OTP..." : "Send Verification OTP"}</span>
              </button>
            </form>
          )}

          {/* ================= STEP 2: OTP ================= */}
          {step === 2 && (
            <form onSubmit={handleVerifyOTP} noValidate>
              <h2>Verify OTP</h2>
              <p className="forgot-desc">
                Enter the 6-digit verification code sent to{" "}
                <strong className="masked-email">{maskedUserEmail}</strong>
              </p>

              <div className="forgot-field-group">
                <label className="otp-field-label">6-Digit OTP Code</label>
                <div className="otp-container">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (inputRefs.current[index] = el)}
                      className="otp-input"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      aria-label={`OTP digit ${index + 1} of 6`}
                      value={digit}
                      onChange={(e) => handleOTPChange(e.target.value, index)}
                      onPaste={(e) => handleOTPPaste(e, index)}
                      onKeyDown={(e) => handleOTPKeyDown(e, index)}
                      autoFocus={index === 0}
                    />
                  ))}
                </div>

                <div className="otp-meta-row">
                  <button
                    type="button"
                    className="change-email-btn"
                    disabled={loading}
                    onClick={() => {
                      setStep(1);
                      setOtp(["", "", "", "", "", ""]);
                      setErrorMsg("");
                      setSuccessMsg("");
                    }}
                  >
                    Change email
                  </button>

                  <span className="otp-timer">
                    {timer > 0 ? (
                      <>Resend in {timer}s</>
                    ) : (
                      <button
                        type="button"
                        className="resend-btn"
                        onClick={() => requestResetOtp({ isResend: true })}
                        disabled={loading}
                      >
                        Resend OTP
                      </button>
                    )}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="forgot-btn"
                disabled={loading}
                aria-busy={loading}
              >
                {loading && <span className="btn-spinner" aria-hidden="true" />}
                <span>{loading ? "Verifying OTP..." : "Verify OTP & Continue"}</span>
              </button>
            </form>
          )}

          {/* ================= STEP 3: New Password ================= */}
          {step === 3 && (
            <form onSubmit={handleResetPassword} noValidate>
              <h2>Create New Password</h2>
              <p className="forgot-desc">
                Set a strong new password for{" "}
                <strong className="masked-email">{maskedUserEmail}</strong>
              </p>

              {/* Live Password Rules Checklist */}
              <ul className="password-checklist" aria-label="Password requirements">
                <li className={hasMinLength ? "met" : ""}>
                  {hasMinLength ? (
                    <FaCheck size={11} aria-hidden="true" />
                  ) : (
                    <span className="rule-dot" aria-hidden="true" />
                  )}
                  <span>At least 8 characters</span>
                </li>
                <li className={hasLetter ? "met" : ""}>
                  {hasLetter ? (
                    <FaCheck size={11} aria-hidden="true" />
                  ) : (
                    <span className="rule-dot" aria-hidden="true" />
                  )}
                  <span>Contains a letter (A–Z)</span>
                </li>
                <li className={hasNumber ? "met" : ""}>
                  {hasNumber ? (
                    <FaCheck size={11} aria-hidden="true" />
                  ) : (
                    <span className="rule-dot" aria-hidden="true" />
                  )}
                  <span>Contains a number (0–9)</span>
                </li>
              </ul>

              <div className="forgot-field-group">
                <label htmlFor="new-password">New Password</label>
                <div className="input-group">
                  <span className="input-group-text" aria-hidden="true">
                    <FaLock />
                  </span>
                  <input
                    ref={newPasswordRef}
                    id="new-password"
                    name="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    className="form-control"
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle btn btn-outline-secondary"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    aria-pressed={showNewPassword}
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              <div className="forgot-field-group">
                <label htmlFor="confirm-password">Confirm New Password</label>
                <div className="input-group">
                  <span className="input-group-text" aria-hidden="true">
                    <FaLock />
                  </span>
                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    className="form-control"
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle btn btn-outline-secondary"
                    aria-label={
                      showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                    }
                    aria-pressed={showConfirmPassword}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>

                {hasConfirmInput && (
                  <p
                    className={`match-status ${
                      passwordsMatch ? "match-ok" : "match-fail"
                    }`}
                  >
                    {passwordsMatch ? (
                      <>
                        <FaCheck size={11} aria-hidden="true" />
                        <span>Passwords match</span>
                      </>
                    ) : (
                      <>
                        <FaTimes size={11} aria-hidden="true" />
                        <span>Passwords do not match</span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="forgot-btn"
                disabled={loading || !allPasswordRulesMet || !passwordsMatch}
                aria-busy={loading}
              >
                {loading && <span className="btn-spinner" aria-hidden="true" />}
                <span>
                  {loading ? "Updating Password..." : "Reset Password"}
                </span>
              </button>
            </form>
          )}

          {/* ================= STEP 4: Done ================= */}
          {step === 4 && (
            <div className="forgot-success-state">
              <div className="success-circle" aria-hidden="true">
                <FaCheckCircle size={32} />
              </div>
              <h2>Password Updated!</h2>
              <p className="forgot-desc">
                Your CKPCET account password has been updated securely. You can now sign in with your new password.
              </p>

              <Link to="/login" className="forgot-btn go-login-link">
                Go to Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
