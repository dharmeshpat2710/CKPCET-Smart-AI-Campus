import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SQLITE_DIR = process.env.DATA_DIR
  ? path.join(path.resolve(process.env.DATA_DIR), "db")
  : __dirname;
if (!fs.existsSync(SQLITE_DIR)) {
  fs.mkdirSync(SQLITE_DIR, { recursive: true });
}
const DB_PATH = path.join(SQLITE_DIR, "auth_security.sqlite");

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const RATE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

let securityDb = null;

function getDb() {
  if (securityDb) return securityDb;
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_credentials (
      user_id TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_reset_sessions (
      email_key TEXT PRIMARY KEY,
      user_id TEXT,
      otp_salt TEXT,
      otp_hash TEXT,
      expires_at INTEGER,
      attempts_left INTEGER NOT NULL DEFAULT 5,
      otp_used INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 0,
      reset_token_hash TEXT,
      reset_expires_at INTEGER,
      reset_used INTEGER NOT NULL DEFAULT 0,
      last_sent_at INTEGER NOT NULL DEFAULT 0,
      window_start INTEGER NOT NULL DEFAULT 0,
      send_count INTEGER NOT NULL DEFAULT 0
    );
  `);
  securityDb = db;
  return securityDb;
}

// =========================================================================
// Salted Password Hashing (node:crypto scrypt) with legacy plaintext support
// =========================================================================
export function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plainPassword, storedValue) {
  if (!plainPassword || !storedValue) return false;
  const candidate = String(plainPassword);
  const stored = String(storedValue);

  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(candidate, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  }

  // Backward-compatibility for existing unhashed seed users so no user is locked out
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(stored, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getSavedPasswordHash(userId) {
  if (!userId) return null;
  const db = getDb();
  const row = db
    .prepare("SELECT password_hash FROM user_credentials WHERE user_id = ?")
    .get(String(userId));
  return row ? row.password_hash : null;
}

export function saveHashedPassword(userId, plainPassword) {
  const db = getDb();
  const hashed = hashPassword(plainPassword);
  db.prepare(
    `INSERT INTO user_credentials (user_id, password_hash, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       password_hash = excluded.password_hash,
       updated_at = excluded.updated_at`
  ).run(String(userId), hashed, Date.now());
  return hashed;
}

export function verifyUserCredential(user, plainPassword) {
  if (!user) return false;
  const overrideHash = getSavedPasswordHash(user.id);
  if (overrideHash) {
    return verifyPassword(plainPassword, overrideHash);
  }
  return verifyPassword(plainPassword, user.password || user.password_hash);
}

// =========================================================================
// Forgot Password OTP Session Management (10m expiry, 1-time use, 5 tries, rate limit)
// =========================================================================
function hashOtpWithSalt(otp, salt) {
  return crypto
    .createHmac("sha256", salt)
    .update(String(otp))
    .digest("hex");
}

function hashResetToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

export function createResetOtpSession(emailKey, userId = null) {
  const db = getDb();
  const now = Date.now();
  const normalizedKey = String(emailKey).trim().toLowerCase();

  const existing = db
    .prepare("SELECT * FROM password_reset_sessions WHERE email_key = ?")
    .get(normalizedKey);

  if (existing) {
    const elapsedSinceLast = now - (existing.last_sent_at || 0);
    if (elapsedSinceLast < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil(
        (RESEND_COOLDOWN_MS - elapsedSinceLast) / 1000
      );
      return {
        allowed: false,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
      };
    }

    const inWindow = now - (existing.window_start || 0) < RATE_WINDOW_MS;
    if (inWindow && (existing.send_count || 0) >= MAX_REQUESTS_PER_WINDOW) {
      const retryAfterSeconds = Math.ceil(
        (RATE_WINDOW_MS - (now - existing.window_start)) / 1000
      );
      return {
        allowed: false,
        retryAfterSeconds,
        message:
          "Too many OTP requests for this email. Please wait a few minutes and try again.",
      };
    }
  }

  const inSameWindow =
    existing && now - (existing.window_start || 0) < RATE_WINDOW_MS;
  const nextWindowStart = inSameWindow ? existing.window_start : now;
  const nextSendCount = inSameWindow ? (existing.send_count || 0) + 1 : 1;

  // Generate OTP only when userId exists; still track rate limits for unknown emails identically
  const otpCode = userId
    ? String(crypto.randomInt(100000, 1000000))
    : null;
  const otpSalt = userId ? crypto.randomBytes(16).toString("hex") : null;
  const otpHash = userId ? hashOtpWithSalt(otpCode, otpSalt) : null;
  const expiresAt = now + OTP_TTL_MS;

  db.prepare(
    `INSERT INTO password_reset_sessions (
      email_key, user_id, otp_salt, otp_hash, expires_at, attempts_left,
      otp_used, verified, reset_token_hash, reset_expires_at, reset_used,
      last_sent_at, window_start, send_count
    ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, NULL, NULL, 0, ?, ?, ?)
    ON CONFLICT(email_key) DO UPDATE SET
      user_id = excluded.user_id,
      otp_salt = excluded.otp_salt,
      otp_hash = excluded.otp_hash,
      expires_at = excluded.expires_at,
      attempts_left = excluded.attempts_left,
      otp_used = 0,
      verified = 0,
      reset_token_hash = NULL,
      reset_expires_at = NULL,
      reset_used = 0,
      last_sent_at = excluded.last_sent_at,
      window_start = excluded.window_start,
      send_count = excluded.send_count`
  ).run(
    normalizedKey,
    userId ? String(userId) : null,
    otpSalt,
    otpHash,
    expiresAt,
    MAX_OTP_ATTEMPTS,
    now,
    nextWindowStart,
    nextSendCount
  );

  return {
    allowed: true,
    otpCode,
    expiresAt,
  };
}

export function verifyResetOtpSession(emailKey, enteredOtp) {
  const db = getDb();
  const now = Date.now();
  const normalizedKey = String(emailKey || "").trim().toLowerCase();
  const cleanOtp = String(enteredOtp || "").trim();

  if (!normalizedKey || !/^\d{6}$/.test(cleanOtp)) {
    return {
      valid: false,
      status: 400,
      message: "Please enter a valid 6-digit OTP code.",
    };
  }

  const row = db
    .prepare("SELECT * FROM password_reset_sessions WHERE email_key = ?")
    .get(normalizedKey);

  if (!row || row.otp_used) {
    return {
      valid: false,
      status: 400,
      message: "Invalid or expired OTP code. Please request a new one.",
    };
  }

  if (!row.expires_at || row.expires_at <= now) {
    db.prepare(
      "UPDATE password_reset_sessions SET otp_used = 1 WHERE email_key = ?"
    ).run(normalizedKey);
    return {
      valid: false,
      status: 400,
      message: "This OTP has expired. Please request a new code.",
    };
  }

  if ((row.attempts_left ?? 0) <= 0) {
    db.prepare(
      "UPDATE password_reset_sessions SET otp_used = 1 WHERE email_key = ?"
    ).run(normalizedKey);
    return {
      valid: false,
      status: 429,
      attemptsLeft: 0,
      message: "Too many failed attempts. Please request a new OTP.",
    };
  }

  let matched = false;
  if (row.user_id && row.otp_salt && row.otp_hash) {
    const candidateHash = hashOtpWithSalt(cleanOtp, row.otp_salt);
    const a = Buffer.from(candidateHash, "hex");
    const b = Buffer.from(row.otp_hash, "hex");
    if (a.length === b.length) {
      matched = crypto.timingSafeEqual(a, b);
    }
  }

  if (!matched) {
    const remaining = Math.max((row.attempts_left ?? MAX_OTP_ATTEMPTS) - 1, 0);
    db.prepare(
      "UPDATE password_reset_sessions SET attempts_left = ?, otp_used = CASE WHEN ? <= 0 THEN 1 ELSE otp_used END WHERE email_key = ?"
    ).run(remaining, remaining, normalizedKey);

    return {
      valid: false,
      status: remaining === 0 ? 429 : 401,
      attemptsLeft: remaining,
      message:
        remaining > 0
          ? `Invalid OTP code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many failed attempts. Please request a new OTP.",
    };
  }

  // OTP verified! Consume OTP (1-time use) and issue single-use reset token
  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = hashResetToken(resetToken);
  const resetExpiresAt = now + RESET_TOKEN_TTL_MS;

  db.prepare(
    `UPDATE password_reset_sessions
     SET otp_used = 1,
         verified = 1,
         reset_token_hash = ?,
         reset_expires_at = ?,
         reset_used = 0
     WHERE email_key = ?`
  ).run(resetTokenHash, resetExpiresAt, normalizedKey);

  return {
    valid: true,
    userId: row.user_id,
    resetToken,
  };
}

export function consumeVerifiedResetToken(emailKey, resetToken) {
  const db = getDb();
  const now = Date.now();
  const normalizedKey = String(emailKey || "").trim().toLowerCase();
  const token = String(resetToken || "").trim();

  if (!normalizedKey || !token) {
    return {
      valid: false,
      status: 403,
      message: "OTP verification is required before resetting your password.",
    };
  }

  const row = db
    .prepare("SELECT * FROM password_reset_sessions WHERE email_key = ?")
    .get(normalizedKey);

  if (
    !row ||
    !row.user_id ||
    row.verified !== 1 ||
    row.reset_used === 1 ||
    !row.reset_token_hash ||
    !row.reset_expires_at ||
    row.reset_expires_at <= now
  ) {
    return {
      valid: false,
      status: 403,
      message:
        "Password reset session is invalid or expired. Please verify your OTP again.",
    };
  }

  const candidateHash = hashResetToken(token);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(row.reset_token_hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return {
      valid: false,
      status: 403,
      message: "Invalid password reset authorization token.",
    };
  }

  // Consume token immediately so it works once
  db.prepare(
    `UPDATE password_reset_sessions
     SET reset_used = 1,
         verified = 0,
         reset_token_hash = NULL
     WHERE email_key = ?`
  ).run(normalizedKey);

  return {
    valid: true,
    userId: row.user_id,
  };
}
