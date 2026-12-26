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
const DB_PATH = path.join(SQLITE_DIR, "auth_captchas.sqlite");

const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CAPTCHA_TTL_MS = 5 * 60 * 1000;

let captchaDb = null;

function getDb() {
  if (captchaDb) return captchaDb;
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_captchas (
      captcha_id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
  `);
  captchaDb = db;
  return captchaDb;
}

function buildCaptchaSvg(code) {
  const width = 180;
  const height = 44;

  const lines = [];
  for (let i = 0; i < 4; i++) {
    const x1 = crypto.randomInt(0, 40);
    const y1 = crypto.randomInt(5, height - 5);
    const x2 = crypto.randomInt(width - 40, width);
    const y2 = crypto.randomInt(5, height - 5);
    lines.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(147, 197, 253, 0.35)" stroke-width="1.5"/>`
    );
  }

  const charsMarkup = code
    .split("")
    .map((ch, idx) => {
      const x = 22 + idx * 32;
      const y = 30 + crypto.randomInt(-3, 4);
      const rotate = crypto.randomInt(-14, 15);
      return `<text x="${x}" y="${y}" transform="rotate(${rotate} ${x} ${y})" fill="#facc15" font-family="Consolas, 'Courier New', monospace" font-size="24" font-weight="800" text-anchor="middle">${ch}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Security CAPTCHA image">
    <defs>
      <linearGradient id="capBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0b2956"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" rx="8" fill="url(#capBg)"/>
    ${lines.join("")}
    ${charsMarkup}
  </svg>`;
}

export function createServerCaptcha() {
  const db = getDb();
  const now = Date.now();

  // Purge expired CAPTCHAs
  db.prepare("DELETE FROM auth_captchas WHERE expires_at <= ?").run(now);

  let code = "";
  for (let i = 0; i < 5; i++) {
    code += CAPTCHA_CHARS.charAt(crypto.randomInt(0, CAPTCHA_CHARS.length));
  }

  const captchaId = crypto.randomUUID();
  const expiresAt = now + CAPTCHA_TTL_MS;

  db.prepare(
    "INSERT INTO auth_captchas (captcha_id, code, expires_at) VALUES (?, ?, ?)"
  ).run(captchaId, code, expiresAt);

  return {
    captchaId,
    svg: buildCaptchaSvg(code),
    expiresInSeconds: Math.floor(CAPTCHA_TTL_MS / 1000),
  };
}

export function verifyAndConsumeCaptcha(captchaId, userInput) {
  const db = getDb();

  if (!captchaId || !userInput) {
    return { valid: false, reason: "Please enter the security CAPTCHA code." };
  }

  const row = db
    .prepare("SELECT code, expires_at FROM auth_captchas WHERE captcha_id = ?")
    .get(String(captchaId));

  // Single-use: expire/consume immediately on attempt
  db.prepare("DELETE FROM auth_captchas WHERE captcha_id = ?").run(
    String(captchaId)
  );

  if (!row) {
    return {
      valid: false,
      reason: "CAPTCHA expired or already used. Please enter the new code.",
    };
  }

  if (row.expires_at <= Date.now()) {
    return {
      valid: false,
      reason: "CAPTCHA has expired. Please enter the new code.",
    };
  }

  const normalizedInput = String(userInput).trim().toUpperCase();
  if (normalizedInput !== row.code) {
    return {
      valid: false,
      reason: "Invalid CAPTCHA code. Please enter the new code.",
    };
  }

  return { valid: true };
}
