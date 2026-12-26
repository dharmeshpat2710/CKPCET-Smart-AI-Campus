import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

let cachedSmtpTransporter = null;

const createTransporter = async () => {
  dotenv.config();

  if (process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_PASS.trim() !== "") {
    if (!cachedSmtpTransporter) {
      console.log(`📡 Initializing pooled SMTP transporter as: ${process.env.SMTP_USER}`);
      cachedSmtpTransporter = nodemailer.createTransport({
        pool: true,
        maxConnections: 3,
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "465", 10),
        secure: parseInt(process.env.SMTP_PORT || "465", 10) === 465,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 8000,
        auth: {
          user: process.env.SMTP_USER.trim(),
          pass: process.env.SMTP_PASS.replace(/\s+/g, ""),
        },
      });
    }
    return cachedSmtpTransporter;
  }

  console.log("ℹ️ No Gmail App Password in .env yet. Using test mailer with preview link.");
  try {
    const testAccount = await nodemailer.createTestAccount();
    return nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  } catch (err) {
    console.warn("Could not create test mailer:", err.message);
    return null;
  }
};

async function dispatchMailFast({ from, to, subject, text, html, replyTo }) {
  // 1. Brevo HTTP API over port 443 (works on Render Free tier, sends to any recipient)
  const brevoKey = String(process.env.BREVO_API_KEY || "").trim();
  if (brevoKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const senderEmail =
        String(process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || "").trim();
      const senderName =
        String(process.env.BREVO_SENDER_NAME || "CKPCET Smart Portal").trim();
      if (senderEmail) {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "api-key": brevoKey,
            "Content-Type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({
            sender: { name: senderName, email: senderEmail },
            to: [{ email: to }],
            ...(replyTo ? { replyTo: { email: replyTo } } : {}),
            subject,
            textContent: text,
            htmlContent: html,
          }),
          signal: controller.signal,
        });
        const payload = await res.json().catch(() => ({}));
        if (res.ok && payload?.messageId) {
          return { messageId: payload.messageId, via: "brevo-https" };
        }
        console.warn("Brevo dispatch warning, trying next mailer:", payload?.message || res.status);
      }
    } catch (err) {
      console.warn("Brevo HTTPS error, trying next mailer:", err.message);
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. Resend HTTP API over port 443
  const resendKey = String(process.env.RESEND_API_KEY || "").trim();
  if (resendKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resendFrom =
        String(process.env.RESEND_FROM || "").trim() ||
        "CKPCET Portal <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [to],
          subject,
          text,
          html,
        }),
        signal: controller.signal,
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.id) {
        return { messageId: payload.id, via: "resend-https" };
      }
      console.warn("Resend dispatch warning, falling back to SMTP:", payload?.message || res.status);
    } catch (err) {
      console.warn("Resend HTTPS error, falling back to SMTP:", err.message);
    } finally {
      clearTimeout(timer);
    }
  }

  const activeTransporter = await createTransporter();
  if (!activeTransporter) {
    throw new Error("Mailer not initialized");
  }
  const info = await activeTransporter.sendMail({
    from,
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text,
    html,
  });
  return { messageId: info.messageId, via: "smtp" };
}

export const sendContactNotificationEmail = async (inquiry) => {
  try {
    const receiverEmail = process.env.RECEIVER_EMAIL || "dharmeshpat2710@gmail.com";
    const senderEmail = process.env.SMTP_USER
      ? `"CKPCET Admissions Desk" <${process.env.SMTP_USER}>`
      : '"CKPCET Admissions Desk" <contact@ckpcet.ac.in>';

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
        .email-container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
        .email-header { background: linear-gradient(135deg, #0f3460 0%, #1e3a8a 100%); padding: 30px 25px; text-align: center; color: #ffffff; }
        .email-header h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
        .email-header p { margin: 6px 0 0; font-size: 13px; color: #cbd5e1; }
        .email-body { padding: 30px 25px; }
        .inquiry-badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 5px 12px; border-radius: 50px; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 15px; }
        .info-grid { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px; }
        .info-row { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 14px; }
        .info-label { font-weight: 600; color: #64748b; }
        .info-val { font-weight: 700; color: #0f172a; }
        .message-box { background: #ffffff; border-left: 4px solid #0b3c7a; padding: 16px 20px; border-radius: 0 12px 12px 0; background-color: #f8fafc; margin-bottom: 25px; }
        .message-box h3 { margin: 0 0 8px; font-size: 14px; color: #0b3c7a; text-transform: uppercase; }
        .message-box p { margin: 0; font-size: 15px; line-height: 1.6; color: #334155; white-space: pre-wrap; }
        .reply-cta { text-align: center; margin-top: 25px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
        .reply-btn { display: inline-block; background: #0b3c7a; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 50px; font-weight: 700; font-size: 14px; }
        .email-footer { background: #f8fafc; padding: 15px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <h1>C.K. Pithawala College of Engineering & Technology</h1>
          <p>GTU Institute Code: 009 · Central Administrative Desk, Surat</p>
        </div>
        
        <div class="email-body">
          <span class="inquiry-badge">New Public Website Enquiry</span>
          <h2 style="margin: 0 0 15px; font-size: 18px; color: #0f2f60;">
            ${inquiry.subject}
          </h2>

          <div class="info-grid">
            <div class="info-row">
              <span class="info-label">Inquiry Ref ID:</span>
              <span class="info-val"><code>${inquiry.id}</code></span>
            </div>
            <div class="info-row">
              <span class="info-label">Sender Full Name:</span>
              <span class="info-val">${inquiry.name}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Sender Email:</span>
              <span class="info-val"><a href="mailto:${inquiry.email}" style="color: #0b3c7a;">${inquiry.email}</a></span>
            </div>
            <div class="info-row">
              <span class="info-label">Mobile Contact:</span>
              <span class="info-val"><a href="tel:${inquiry.phone}" style="color: #0b3c7a;">${inquiry.phone}</a></span>
            </div>
            <div class="info-row" style="margin-bottom: 0;">
              <span class="info-label">Date & Time:</span>
              <span class="info-val">${new Date(inquiry.receivedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>
            </div>
          </div>

          <div class="message-box">
            <h3>Inquiry Message Details:</h3>
            <p>"${inquiry.message}"</p>
          </div>

          <div class="reply-cta">
            <a href="mailto:${inquiry.email}?subject=Re: ${encodeURIComponent(inquiry.subject)} [Ref: ${inquiry.id}]" class="reply-btn">
              Directly Reply to ${inquiry.name}
            </a>
            <p style="margin: 10px 0 0; font-size: 12px; color: #64748b;">
              Clicking the button will open your email client to reply directly to ${inquiry.email}
            </p>
          </div>
        </div>

        <div class="email-footer">
          C.K. Pithawala College of Engineering & Technology, Dumas Road, Surat – 395007<br/>
          Official Desk: dharmeshpat2710@gmail.com · Smart AI Campus Management System
        </div>
      </div>
    </body>
    </html>
    `;

    const mailOptions = {
      from: senderEmail,
      to: receiverEmail,
      replyTo: inquiry.email,
      subject: `[CKPCET Inquiry] ${inquiry.subject} — From ${inquiry.name}`,
      text: `New Inquiry from ${inquiry.name} (${inquiry.email}, ${inquiry.phone}):\n\nSubject: ${inquiry.subject}\n\nMessage:\n${inquiry.message}\n\nRef ID: ${inquiry.id}`,
      html: htmlContent,
    };

    const info = await dispatchMailFast(mailOptions);
    return { success: true, messageId: info.messageId, deliveredTo: receiverEmail };
  } catch (error) {
    console.error("Error sending notification email:", error);
    return { success: false, error: error.message };
  }
};

export const sendLoginOtpEmail = async ({ email, name, otpCode, role, enrollment }) => {
  try {
    const senderEmail = process.env.SMTP_USER
      ? `"CKPCET Smart Portal 2FA" <${process.env.SMTP_USER}>`
      : '"CKPCET Smart Portal 2FA" <auth@ckpcet.ac.in>';

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
        .email-container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 18px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.09); border: 1px solid #e2e8f0; }
        .email-header { background: linear-gradient(135deg, #0f3460 0%, #1e3a8a 100%); padding: 32px 25px; text-align: center; color: #ffffff; }
        .email-header h1 { margin: 0; font-size: 20px; font-weight: 800; }
        .email-header p { margin: 6px 0 0; font-size: 13px; color: #cbd5e1; }
        .email-body { padding: 35px 30px; text-align: center; }
        .user-greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
        .subtitle { font-size: 14px; color: #64748b; margin-bottom: 24px; line-height: 1.5; }
        .otp-box { background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 2px dashed #3b82f6; border-radius: 16px; padding: 22px 15px; margin: 0 auto 24px; max-width: 320px; }
        .otp-code { font-size: 36px; font-weight: 900; letter-spacing: 0.25em; color: #1e3a8a; font-family: 'Courier New', monospace; margin: 0; }
        .otp-note { font-size: 12px; color: #64748b; margin-top: 8px; font-weight: 600; }
        .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 22px; text-align: left; font-size: 13px; }
        .info-card div { margin-bottom: 5px; color: #475569; }
        .info-card strong { color: #0f172a; }
        .security-warning { font-size: 12px; color: #94a3b8; line-height: 1.5; border-top: 1px solid #e2e8f0; padding-top: 18px; }
        .email-footer { background: #f8fafc; padding: 15px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <h1>C.K. Pithawala College of Engineering & Technology</h1>
          <p>Smart AI Campus Portal · GTU Institute Code: 009</p>
        </div>

        <div class="email-body">
          <div class="user-greeting">Hello, ${name}! 👋</div>
          <p class="subtitle">
            You requested a secure One-Time Password (OTP) to log into the <strong>CKPCET ${role.toUpperCase()} Portal</strong>.
          </p>

          <div class="otp-box">
            <div class="otp-code">${otpCode}</div>
            <div class="otp-note">Valid for 5 minutes only</div>
          </div>

          <div class="info-card">
            <div><strong>User Name:</strong> ${name}</div>
            ${enrollment ? `<div><strong>GTU Enrollment / ID:</strong> ${enrollment}</div>` : ""}
            <div><strong>Destination Email:</strong> ${email}</div>
            <div><strong>Timestamp:</strong> ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</div>
          </div>

          <div class="security-warning">
            🛡️ If you did not request this login code, please ignore this email or notify the CKPCET IT Administrator immediately.
          </div>
        </div>

        <div class="email-footer">
          C.K. Pithawala College of Engineering & Technology, Surat – 395007<br/>
          Smart AI Campus Management System · Automated Security Dispatcher
        </div>
      </div>
    </body>
    </html>
    `;

    const mailOptions = {
      from: senderEmail,
      to: email,
      subject: `[CKPCET 2FA OTP] ${otpCode} is your verification code for Smart Campus Login`,
      text: `Hello ${name},\n\nYour 6-digit 2FA login verification code for CKPCET Smart Campus is: ${otpCode}\n\nThis code expires in 5 minutes.`,
      html: htmlContent,
    };

    const info = await dispatchMailFast(mailOptions);
    return { success: true, messageId: info.messageId, deliveredTo: email };
  } catch (error) {
    console.error("Error sending OTP email:", error);
    return { success: false, error: error.message };
  }
};

export const sendPasswordResetOtpEmail = async ({ email, name, otpCode }) => {
  try {
    const senderEmail = process.env.SMTP_USER
      ? `"CKPCET Security Desk" <${process.env.SMTP_USER}>`
      : '"CKPCET Security Desk" <auth@ckpcet.ac.in>';

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
        .email-container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 18px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.09); border: 1px solid #e2e8f0; }
        .email-header { background: linear-gradient(135deg, #0b3c7a 0%, #1e3a8a 100%); padding: 32px 25px; text-align: center; color: #ffffff; }
        .email-header h1 { margin: 0; font-size: 20px; font-weight: 800; }
        .email-header p { margin: 6px 0 0; font-size: 13px; color: #cbd5e1; }
        .email-body { padding: 35px 30px; text-align: center; }
        .user-greeting { font-size: 17px; font-weight: 750; color: #0f172a; margin-bottom: 8px; }
        .subtitle { font-size: 14px; color: #64748b; margin-bottom: 24px; line-height: 1.5; }
        .otp-box { background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); border: 2px dashed #ef4444; border-radius: 16px; padding: 22px 15px; margin: 0 auto 24px; max-width: 320px; }
        .otp-code { font-size: 36px; font-weight: 900; letter-spacing: 0.25em; color: #dc2626; font-family: 'Courier New', monospace; margin: 0; }
        .otp-note { font-size: 12px; color: #991b1b; margin-top: 8px; font-weight: 600; }
        .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 22px; text-align: left; font-size: 13px; }
        .security-warning { font-size: 12px; color: #dc2626; line-height: 1.5; border-top: 1px solid #e2e8f0; padding-top: 18px; font-weight: 600; }
        .email-footer { background: #f8fafc; padding: 15px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <h1>C.K. Pithawala College of Engineering & Technology</h1>
          <p>Password Reset Verification · GTU Institute Code: 009</p>
        </div>

        <div class="email-body">
          <div class="user-greeting">Password Reset Request</div>
          <p class="subtitle">
            Hello <strong>${name}</strong>, a request was received to reset the password for your CKPCET Smart Campus Account.
          </p>

          <div class="otp-box">
            <div class="otp-code">${otpCode}</div>
            <div class="otp-note">Valid for 10 minutes only</div>
          </div>

          <div class="info-card">
            <div><strong>Account Email:</strong> ${email}</div>
            <div><strong>Requested At:</strong> ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</div>
          </div>

          <div class="security-warning">
            ⚠️ If you did not initiate this password reset, please contact the CKPCET System Administrator immediately to secure your account.
          </div>
        </div>

        <div class="email-footer">
          C.K. Pithawala College of Engineering & Technology, Surat – 395007<br/>
          Smart AI Campus Management System · Automated Security Desk
        </div>
      </div>
    </body>
    </html>
    `;

    const mailOptions = {
      from: senderEmail,
      to: email,
      subject: `[CKPCET Password Reset] ${otpCode} is your verification code to reset password`,
      text: `Hello ${name},\n\nYour 6-digit password reset verification code for CKPCET Smart Campus is: ${otpCode}\n\nThis code expires in 10 minutes.`,
      html: htmlContent,
    };

    const info = await dispatchMailFast(mailOptions);
    console.log(`🔐 Password Reset OTP [${otpCode}] sent to ${email} via ${info.via}`);
    return { success: true, messageId: info.messageId, deliveredTo: email };
  } catch (error) {
    console.error("Error sending reset email:", error);
    return { success: false, error: error.message };
  }
};
  
const escapeEmailHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const sendFeeReminderEmail = async ({
  name,
  enrollment,
  department,
  semester,
  due,
  total,
  paid,
  targetEmail,
}) => {
  try {
    const recipient = String(targetEmail || "").trim();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      return {
        success: false,
        message: "Student does not have a valid registered email address on file.",
      };
    }

    const feePortalUrl = `${String(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "")}/student/fees`;
    const safeFeePortalUrl = escapeEmailHtml(feePortalUrl);

    const accountsEmail = process.env.SMTP_USER?.trim() || "accounts@ckpcet.ac.in";
    const senderEmail = process.env.SMTP_USER
      ? `"CKPCET Accounts Department" <${process.env.SMTP_USER.trim()}>`
      : '"CKPCET Accounts Department" <accounts@ckpcet.ac.in>';

    const safeName = escapeEmailHtml(name);
    const safeEnrollment = escapeEmailHtml(enrollment);
    const safeDepartment = escapeEmailHtml(department);
    const safeSemester = escapeEmailHtml(semester);
    const safeDue = escapeEmailHtml(due);
    const safeTotal = escapeEmailHtml(total);
    const safePaid = escapeEmailHtml(paid);
    const safeAccountsEmail = escapeEmailHtml(accountsEmail);

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
        .email-container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
        .email-header { background: linear-gradient(135deg, #0b3c7a 0%, #1e40af 100%); padding: 30px 25px; text-align: center; color: #ffffff; }
        .email-header h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
        .email-header p { margin: 6px 0 0; font-size: 13px; color: #cbd5e1; }
        .email-body { padding: 30px 25px; }
        .urgent-badge { display: inline-block; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; padding: 6px 14px; border-radius: 50px; font-size: 12px; font-weight: 800; text-transform: uppercase; margin-bottom: 15px; }
        .student-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px; }
        .info-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
        .info-label { font-weight: 600; color: #64748b; }
        .info-val { font-weight: 700; color: #0f172a; }
        .due-card { background: #fff1f2; border: 2px dashed #e11d48; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 25px; }
        .due-title { margin: 0; font-size: 13px; color: #9f1239; font-weight: 700; text-transform: uppercase; }
        .due-amount { margin: 6px 0; font-size: 32px; font-weight: 850; color: #be123c; }
        .due-note { margin: 0; font-size: 12px; color: #881337; }
        .cta-box { text-align: center; margin-top: 25px; }
        .pay-btn { display: inline-block; background: #0b3c7a; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 50px; font-weight: 800; font-size: 14px; box-shadow: 0 4px 15px rgba(11,60,122,0.3); }
        .email-footer { background: #f8fafc; padding: 18px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; line-height: 1.6; }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <h1>C.K. Pithawala College of Engineering &amp; Technology</h1>
          <p>GTU Institute Code: 009 · Central Accounts &amp; Finance Cell, Surat</p>
        </div>

        <div class="email-body">
          <span class="urgent-badge">Fee Payment Reminder</span>
          <h2 style="margin: 0 0 12px; font-size: 18px; color: #0f2f60;">
            Pending Semester Tuition Fee Notice
          </h2>
          <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
            Dear <strong>${safeName}</strong> (Enrollment No: <code>${safeEnrollment}</code>),<br/>
            This is an official automated notification from the CKPCET Accounts Department regarding your outstanding semester fee balance.
          </p>

          <div class="due-card">
            <p class="due-title">Outstanding Fee Amount Due</p>
            <div class="due-amount">${safeDue}</div>
            <p class="due-note">Please complete payment before the upcoming term registration deadline to avoid late administrative fines.</p>
          </div>

          <div class="student-box">
            <div class="info-row">
              <span class="info-label">Student Name:</span>
              <span class="info-val">${safeName}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Enrollment Number:</span>
              <span class="info-val">${safeEnrollment}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Department:</span>
              <span class="info-val">${safeDepartment}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Current Semester:</span>
              <span class="info-val">Semester ${safeSemester}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Total Term Fee:</span>
              <span class="info-val">${safeTotal}</span>
            </div>
            <div class="info-row" style="margin-bottom: 0;">
              <span class="info-label">Amount Paid So Far:</span>
              <span class="info-val" style="color: #16a34a;">${safePaid}</span>
            </div>
          </div>

          <div class="cta-box">
            <a href="${safeFeePortalUrl}" class="pay-btn">
              Pay Online via Student Portal →
            </a>
            <p style="margin: 12px 0 0; font-size: 12px; color: #64748b;">
              Review your ledger and generate receipts through the Student Portal.
            </p>
          </div>
        </div>

        <div class="email-footer">
          C.K. Pithawala College of Engineering &amp; Technology, Dumas Road, Surat – 395007<br/>
          Official Accounts Desk: ${safeAccountsEmail}
        </div>
      </div>
    </body>
    </html>
    `;

    const cleanSubjectName = String(name || "").replace(/[\r\n]+/g, " ").trim();
    const cleanSubjectEnr = String(enrollment || "").replace(/[\r\n]+/g, " ").trim();
    const cleanSubjectDue = String(due || "").replace(/[\r\n]+/g, " ").trim();

    const mailOptions = {
      from: senderEmail,
      to: recipient,
      subject: `[CKPCET Fee Reminder] Outstanding Semester Fee Due for ${cleanSubjectName} (${cleanSubjectEnr}) - ${cleanSubjectDue}`,
      text: `Dear ${cleanSubjectName} (${cleanSubjectEnr}),\n\nThis is an official payment reminder from CKPCET Accounts Department regarding your outstanding semester fee of ${cleanSubjectDue}.\n\nTotal Fee: ${total}\nPaid: ${paid}\nDue: ${due}\n\nPlease pay via the Student Portal: ${feePortalUrl}\n\nAccounts Desk: ${accountsEmail}`,
      html: htmlContent,
    };

    const info = await dispatchMailFast(mailOptions);
    console.log(`Fee Reminder Email dispatched to ${recipient} for student ${cleanSubjectName} (${cleanSubjectEnr})`);
    return { success: true, messageId: info.messageId, deliveredTo: recipient };
  } catch (error) {
    console.error("Error sending fee reminder email:", error);
    return { success: false, message: error.message, error: error.message };
  }
};

export const sendEmailChangeOtpEmail = async ({ email, name, otpCode, enrollment }) => {
  try {
    const senderEmail = process.env.SMTP_USER
      ? `"CKPCET Student Portal" <${process.env.SMTP_USER}>`
      : '"CKPCET Student Portal" <auth@ckpcet.ac.in>';

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
        .email-container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; }
        .email-header { background: linear-gradient(135deg, #0b3c7a 0%, #1d4ed8 100%); padding: 28px 24px; text-align: center; color: #ffffff; }
        .email-header h1 { margin: 0; font-size: 19px; font-weight: 800; }
        .email-body { padding: 30px 26px; text-align: center; }
        .otp-box { background: #eff6ff; border: 2px dashed #2563eb; border-radius: 14px; padding: 18px; margin: 20px auto; max-width: 280px; }
        .otp-code { font-size: 32px; font-weight: 900; letter-spacing: 0.24em; color: #0b3c7a; font-family: 'Courier New', monospace; margin: 0; }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <h1>CKPCET Email Verification</h1>
        </div>
        <div class="email-body">
          <p>Hello <strong>${name}</strong> (${enrollment}),</p>
          <p>Use this one-time code to verify your new email address on your student profile:</p>
          <div class="otp-box">
            <p class="otp-code">${otpCode}</p>
          </div>
          <p style="font-size: 13px; color: #64748b;">This code expires in 10 minutes. If you did not request an email change, ignore this message.</p>
        </div>
      </div>
    </body>
    </html>
    `;

    const info = await dispatchMailFast({
      from: senderEmail,
      to: email,
      subject: `[CKPCET] Verify New Student Email (${otpCode})`,
      text: `Hello ${name} (${enrollment}),\n\nYour OTP to verify your new student profile email is: ${otpCode}\nIt expires in 10 minutes.`,
      html: htmlContent,
    });

    return { success: true, messageId: info.messageId, deliveredTo: email };
  } catch (error) {
    console.error("Error sending email-change OTP:", error);
    return { success: false, error: error.message };
  }
};

