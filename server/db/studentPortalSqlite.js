import path from "path";
import fs from "fs";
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
const DB_PATH = path.join(SQLITE_DIR, "student_portal.sqlite");
const CLIENT_PUBLIC_DIR = path.resolve(__dirname, "../../client/public");
const SERVER_UPLOADS_DIR = process.env.DATA_DIR
  ? path.join(path.resolve(process.env.DATA_DIR), "uploads")
  : path.resolve(__dirname, "../uploads");

let dbInstance = null;

function formatLocalIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysIso(baseDate, offsetDays) {
  const copy = new Date(baseDate.getTime());
  copy.setDate(copy.getDate() + offsetDays);
  return formatLocalIsoDate(copy);
}

const IT_SEM5_TIMETABLE = [
  // Monday
  { weekday: "Monday", time_slot: "08:30 - 09:20", start_minutes: 510, end_minutes: 560, subject: "Advanced DBMS", faculty: "Prof. Rahul Shah", room: "Lab 304" },
  { weekday: "Monday", time_slot: "09:20 - 10:10", start_minutes: 560, end_minutes: 610, subject: "Web Application Dev", faculty: "Prof. Suhani Chauhan", room: "Room 201" },
  { weekday: "Monday", time_slot: "10:30 - 11:20", start_minutes: 630, end_minutes: 680, subject: "Computer Networks", faculty: "Prof. Amit Desai", room: "Room 202" },
  { weekday: "Monday", time_slot: "11:20 - 12:10", start_minutes: 680, end_minutes: 730, subject: "Operating Systems", faculty: "Prof. Priya Mehta", room: "Room 201" },
  { weekday: "Monday", time_slot: "01:30 - 02:20", start_minutes: 810, end_minutes: 860, subject: "ADBMS Lab", faculty: "Prof. Rahul Shah", room: "Lab 304" },
  { weekday: "Monday", time_slot: "02:20 - 03:10", start_minutes: 860, end_minutes: 910, subject: "ADBMS Lab", faculty: "Prof. Rahul Shah", room: "Lab 304" },

  // Tuesday
  { weekday: "Tuesday", time_slot: "08:30 - 09:20", start_minutes: 510, end_minutes: 560, subject: "Operating Systems", faculty: "Prof. Priya Mehta", room: "Room 201" },
  { weekday: "Tuesday", time_slot: "09:20 - 10:10", start_minutes: 560, end_minutes: 610, subject: "Theory of Computation", faculty: "Prof. Vivek Joshi", room: "Room 202" },
  { weekday: "Tuesday", time_slot: "10:30 - 11:20", start_minutes: 630, end_minutes: 680, subject: "Web Application Dev", faculty: "Prof. Suhani Chauhan", room: "Room 201" },
  { weekday: "Tuesday", time_slot: "11:20 - 12:10", start_minutes: 680, end_minutes: 730, subject: "Advanced DBMS", faculty: "Prof. Rahul Shah", room: "Room 202" },
  { weekday: "Tuesday", time_slot: "01:30 - 02:20", start_minutes: 810, end_minutes: 860, subject: "OS Lab", faculty: "Prof. Priya Mehta", room: "Lab 305" },
  { weekday: "Tuesday", time_slot: "02:20 - 03:10", start_minutes: 860, end_minutes: 910, subject: "OS Lab", faculty: "Prof. Priya Mehta", room: "Lab 305" },

  // Wednesday
  { weekday: "Wednesday", time_slot: "08:30 - 09:20", start_minutes: 510, end_minutes: 560, subject: "Computer Networks", faculty: "Prof. Amit Desai", room: "Room 202" },
  { weekday: "Wednesday", time_slot: "09:20 - 10:10", start_minutes: 560, end_minutes: 610, subject: "Advanced DBMS", faculty: "Prof. Rahul Shah", room: "Room 201" },
  { weekday: "Wednesday", time_slot: "10:30 - 11:20", start_minutes: 630, end_minutes: 680, subject: "Theory of Computation", faculty: "Prof. Vivek Joshi", room: "Room 201" },
  { weekday: "Wednesday", time_slot: "11:20 - 12:10", start_minutes: 680, end_minutes: 730, subject: "Web Application Dev", faculty: "Prof. Suhani Chauhan", room: "Room 202" },
  { weekday: "Wednesday", time_slot: "01:30 - 02:20", start_minutes: 810, end_minutes: 860, subject: "WAD Lab", faculty: "Prof. Suhani Chauhan", room: "Lab 301" },
  { weekday: "Wednesday", time_slot: "02:20 - 03:10", start_minutes: 860, end_minutes: 910, subject: "WAD Lab", faculty: "Prof. Suhani Chauhan", room: "Lab 301" },

  // Thursday
  { weekday: "Thursday", time_slot: "08:30 - 09:20", start_minutes: 510, end_minutes: 560, subject: "Theory of Computation", faculty: "Prof. Vivek Joshi", room: "Room 201" },
  { weekday: "Thursday", time_slot: "09:20 - 10:10", start_minutes: 560, end_minutes: 610, subject: "Computer Networks", faculty: "Prof. Amit Desai", room: "Room 202" },
  { weekday: "Thursday", time_slot: "10:30 - 11:20", start_minutes: 630, end_minutes: 680, subject: "Advanced DBMS", faculty: "Prof. Rahul Shah", room: "Room 201" },
  { weekday: "Thursday", time_slot: "11:20 - 12:10", start_minutes: 680, end_minutes: 730, subject: "Operating Systems", faculty: "Prof. Priya Mehta", room: "Room 202" },
  { weekday: "Thursday", time_slot: "01:30 - 02:20", start_minutes: 810, end_minutes: 860, subject: "CN Lab", faculty: "Prof. Amit Desai", room: "Lab 302" },
  { weekday: "Thursday", time_slot: "02:20 - 03:10", start_minutes: 860, end_minutes: 910, subject: "CN Lab", faculty: "Prof. Amit Desai", room: "Lab 302" },

  // Friday
  { weekday: "Friday", time_slot: "08:30 - 09:20", start_minutes: 510, end_minutes: 560, subject: "Web Application Dev", faculty: "Prof. Suhani Chauhan", room: "Room 201" },
  { weekday: "Friday", time_slot: "09:20 - 10:10", start_minutes: 560, end_minutes: 610, subject: "Operating Systems", faculty: "Prof. Priya Mehta", room: "Room 202" },
  { weekday: "Friday", time_slot: "10:30 - 11:20", start_minutes: 630, end_minutes: 680, subject: "Theory of Computation", faculty: "Prof. Vivek Joshi", room: "Room 201" },
  { weekday: "Friday", time_slot: "11:20 - 12:10", start_minutes: 680, end_minutes: 730, subject: "Computer Networks", faculty: "Prof. Amit Desai", room: "Room 202" },
  { weekday: "Friday", time_slot: "01:30 - 02:20", start_minutes: 810, end_minutes: 860, subject: "Project / Seminar", faculty: "Department Faculty", room: "Seminar Hall" },
  { weekday: "Friday", time_slot: "02:20 - 03:10", start_minutes: 860, end_minutes: 910, subject: "Library / Mentoring", faculty: "Prof. Suhani Chauhan", room: "Central Library" },
];

function ensureInitialized(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS student_timetable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department TEXT NOT NULL,
      semester INTEGER NOT NULL,
      weekday TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      start_minutes INTEGER NOT NULL,
      end_minutes INTEGER NOT NULL,
      subject TEXT NOT NULL,
      faculty TEXT NOT NULL,
      room TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_student_timetable_lookup
      ON student_timetable (department, semester, weekday, start_minutes);

    CREATE TABLE IF NOT EXISTS campus_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      color TEXT NOT NULL DEFAULT '#2563eb',
      department TEXT NOT NULL DEFAULT 'All',
      venue TEXT NOT NULL DEFAULT 'Main Auditorium',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_campus_events_date
      ON campus_events (event_date);

    CREATE TABLE IF NOT EXISTS course_catalog_meta (
      course_code TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      syllabus_path TEXT
    );

    CREATE TABLE IF NOT EXISTS student_course_marks (
      enrollment TEXT NOT NULL,
      course_code TEXT NOT NULL,
      cia1 INTEGER NOT NULL,
      cia1_max INTEGER NOT NULL DEFAULT 20,
      cia2 INTEGER NOT NULL,
      cia2_max INTEGER NOT NULL DEFAULT 20,
      practical INTEGER NOT NULL,
      practical_max INTEGER NOT NULL DEFAULT 30,
      attendance_marks INTEGER NOT NULL,
      attendance_max INTEGER NOT NULL DEFAULT 5,
      PRIMARY KEY (enrollment, course_code)
    );

    CREATE TABLE IF NOT EXISTS student_subject_attendance (
      enrollment TEXT NOT NULL,
      course_code TEXT NOT NULL,
      course_name TEXT NOT NULL,
      attended INTEGER NOT NULL,
      total INTEGER NOT NULL,
      PRIMARY KEY (enrollment, course_code)
    );

    CREATE TABLE IF NOT EXISTS student_semester_results (
      enrollment TEXT NOT NULL,
      semester INTEGER NOT NULL,
      department TEXT NOT NULL,
      exam_session TEXT NOT NULL,
      spi REAL NOT NULL,
      cpi REAL NOT NULL,
      result_status TEXT NOT NULL,
      subjects_json TEXT NOT NULL,
      PRIMARY KEY (enrollment, semester)
    );

    CREATE TABLE IF NOT EXISTS email_change_otps (
      user_id TEXT PRIMARY KEY,
      enrollment TEXT NOT NULL,
      new_email TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_sent_at INTEGER NOT NULL,
      request_count INTEGER NOT NULL DEFAULT 1,
      window_start_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_settings (
      user_id TEXT PRIMARY KEY,
      enrollment TEXT NOT NULL,
      exam_alerts INTEGER NOT NULL DEFAULT 1,
      assignment_alerts INTEGER NOT NULL DEFAULT 1,
      fee_alerts INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS library_books (
      id TEXT PRIMARY KEY,
      isbn TEXT NOT NULL,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      copies_available INTEGER NOT NULL,
      total_copies INTEGER NOT NULL,
      shelf TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS library_issued_books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment TEXT NOT NULL,
      book_id TEXT NOT NULL,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      isbn TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      return_date TEXT,
      status TEXT NOT NULL,
      fine TEXT NOT NULL DEFAULT '₹0.00'
    );

    CREATE TABLE IF NOT EXISTS library_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment TEXT NOT NULL,
      book_id TEXT NOT NULL,
      reserved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      status TEXT NOT NULL DEFAULT 'Reserved',
      UNIQUE(enrollment, book_id)
    );

    CREATE TABLE IF NOT EXISTS student_notice_bookmarks (
      enrollment TEXT NOT NULL,
      notice_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (enrollment, notice_id)
    );

    CREATE TABLE IF NOT EXISTS ai_chat_rate_limits (
      user_id TEXT PRIMARY KEY,
      window_start_at INTEGER NOT NULL,
      request_count INTEGER NOT NULL,
      last_request_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faculty_profile_extras (
      faculty_id TEXT PRIMARY KEY,
      office_hours TEXT NOT NULL DEFAULT '',
      subjects TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      funded_grants TEXT NOT NULL DEFAULT '',
      memberships TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS faculty_settings (
      user_id TEXT PRIMARY KEY,
      faculty_id TEXT NOT NULL,
      submission_alerts INTEGER NOT NULL DEFAULT 1,
      exam_duty_alerts INTEGER NOT NULL DEFAULT 1,
      department_circulars INTEGER NOT NULL DEFAULT 1,
      preferred_slot TEXT NOT NULL DEFAULT 'Morning Slots (09:00 AM – 01:00 PM)',
      consultation_hours TEXT NOT NULL DEFAULT 'Friday Afternoon (02:00 PM – 04:10 PM)',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contact_rate_limits (
      rate_key TEXT PRIMARY KEY,
      window_start_at INTEGER NOT NULL,
      request_count INTEGER NOT NULL,
      last_request_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS course_study_materials (
      material_id TEXT PRIMARY KEY,
      course_code TEXT NOT NULL,
      course_name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Lecture Notes',
      original_filename TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      file_size_bytes INTEGER NOT NULL DEFAULT 0,
      file_size_label TEXT NOT NULL DEFAULT '0 KB',
      uploaded_by_faculty_id TEXT NOT NULL,
      uploaded_by_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_course_study_materials_code
      ON course_study_materials (course_code, created_at DESC);

    CREATE TABLE IF NOT EXISTS fee_reminder_logs (
      enrollment TEXT PRIMARY KEY,
      last_sent_at INTEGER NOT NULL,
      recipient_email TEXT NOT NULL,
      due_amount REAL NOT NULL DEFAULT 0,
      sent_by TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS admin_change_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      domain TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      changed_by_id TEXT NOT NULL,
      changed_by_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      before_json TEXT,
      after_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_admin_audit_domain_entity
      ON admin_change_audit_logs (domain, entity_id, id DESC);

    CREATE TABLE IF NOT EXISTS admin_system_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      academic_session TEXT NOT NULL DEFAULT 'Academic Term 2026 - 2027 (Odd & Even Semesters)',
      fee_reminder_emails_enabled INTEGER NOT NULL DEFAULT 1,
      inquiry_emails_enabled INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    INSERT OR IGNORE INTO admin_system_settings (
      id, academic_session, fee_reminder_emails_enabled, inquiry_emails_enabled, updated_by
    ) VALUES (
      1, 'Academic Term 2026 - 2027 (Odd & Even Semesters)', 1, 1, 'System Default'
    );
  `);

  const timetableCols = db
    .prepare("PRAGMA table_info(student_timetable)")
    .all()
    .map((c) => c.name);
  if (!timetableCols.includes("course_code")) {
    db.exec("ALTER TABLE student_timetable ADD COLUMN course_code TEXT NOT NULL DEFAULT '';");
  }
  if (!timetableCols.includes("session_type")) {
    db.exec("ALTER TABLE student_timetable ADD COLUMN session_type TEXT NOT NULL DEFAULT 'Theory Lecture';");
  }
  if (!timetableCols.includes("batch")) {
    db.exec("ALTER TABLE student_timetable ADD COLUMN batch TEXT NOT NULL DEFAULT 'All';");
  }
  if (!timetableCols.includes("faculty_id")) {
    db.exec("ALTER TABLE student_timetable ADD COLUMN faculty_id TEXT NOT NULL DEFAULT '';");
  }

  const libBookCols = db
    .prepare("PRAGMA table_info(library_books)")
    .all()
    .map((c) => c.name);
  if (!libBookCols.includes("is_archived")) {
    db.exec("ALTER TABLE library_books ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0;");
  }
  if (!libBookCols.includes("archived_at")) {
    db.exec("ALTER TABLE library_books ADD COLUMN archived_at TEXT DEFAULT '';");
  }

  const issuedBookCols = db
    .prepare("PRAGMA table_info(library_issued_books)")
    .all()
    .map((c) => c.name);
  if (!issuedBookCols.includes("student_name")) {
    db.exec("ALTER TABLE library_issued_books ADD COLUMN student_name TEXT NOT NULL DEFAULT '';");
  }
  if (!issuedBookCols.includes("due_date_iso")) {
    db.exec("ALTER TABLE library_issued_books ADD COLUMN due_date_iso TEXT NOT NULL DEFAULT '';");
  }

  const timetableCount = db.prepare("SELECT COUNT(*) AS cnt FROM student_timetable").get().cnt;
  if (timetableCount === 0) {
    const insertSlot = db.prepare(`
      INSERT INTO student_timetable (
        department, semester, weekday, time_slot, start_minutes, end_minutes, subject, faculty, room,
        course_code, session_type, batch, faculty_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const slot of IT_SEM5_TIMETABLE) {
      const isLab = String(slot.subject || "").toLowerCase().includes("lab");
      insertSlot.run(
        "Information Technology",
        5,
        slot.weekday,
        slot.time_slot,
        slot.start_minutes,
        slot.end_minutes,
        slot.subject,
        slot.faculty,
        slot.room,
        "",
        isLab ? "Practical Laboratory" : "Theory Lecture",
        "All",
        slot.faculty === "Prof. Suhani Chauhan" ? "CKP2022" : ""
      );
    }
  } else {
    db.prepare(`
      UPDATE student_timetable
      SET faculty_id = 'CKP2022'
      WHERE faculty_id = '' AND lower(faculty) = 'prof. suhani chauhan'
    `).run();
    db.prepare(`
      UPDATE student_timetable
      SET session_type = 'Practical Laboratory'
      WHERE session_type = 'Theory Lecture' AND lower(subject) LIKE '%lab%'
    `).run();
  }

  const eventsCount = db.prepare("SELECT COUNT(*) AS cnt FROM campus_events").get().cnt;
  if (eventsCount === 0) {
    const today = new Date();
    const insertEvent = db.prepare(`
      INSERT INTO campus_events (title, event_date, category, color, department, venue)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const initialEvents = [
      // Historical events (filtered out on dashboard)
      { title: "Orientation & Semester Kickoff", event_date: "2026-07-15", category: "Academic", color: "#2563eb", department: "All", venue: "Main Auditorium" },
      { title: "Mid Semester Exam", event_date: "2026-08-20", category: "Exam", color: "#f59e0b", department: "All", venue: "Exam Hall A" },
      // Upcoming events (intentionally seeded unsorted to verify date sorting)
      { title: "Campus Placement Drive", event_date: addDaysIso(today, 21), category: "Placement", color: "#10b981", department: "All", venue: "T&P Seminar Hall" },
      { title: "AI & Cloud Workshop", event_date: addDaysIso(today, 2), category: "Workshop", color: "#2563eb", department: "All", venue: "Seminar Hall" },
      { title: "HackCKPCET Innovation Showcase", event_date: addDaysIso(today, 12), category: "Hackathon", color: "#7c3aed", department: "All", venue: "Central Auditorium" },
      { title: "GTU Practical Viva Schedule", event_date: addDaysIso(today, 6), category: "Exam", color: "#f59e0b", department: "Information Technology", venue: "IT Labs 301-305" },
    ];
    for (const ev of initialEvents) {
      insertEvent.run(ev.title, ev.event_date, ev.category, ev.color, ev.department, ev.venue);
    }
  }

  const booksCount = db.prepare("SELECT COUNT(*) AS cnt FROM library_books").get().cnt;
  if (booksCount === 0) {
    const insertBook = db.prepare(`
      INSERT INTO library_books (id, isbn, title, author, category, copies_available, total_copies, shelf)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const INITIAL_BOOKS = [
      ["BK101", "978-0073523323", "Database System Concepts (7th Edition)", "Abraham Silberschatz, Henry F. Korth", "Information Technology", 8, 12, "A2-Rack 04"],
      ["BK102", "978-0131103627", "The C Programming Language", "Brian W. Kernighan, Dennis M. Ritchie", "Computer Engineering", 14, 18, "A1-Rack 02"],
      ["BK103", "978-0262033848", "Introduction to Algorithms (CLRS 3rd Edition)", "Thomas H. Cormen, Charles E. Leiserson", "Information Technology", 5, 10, "A3-Rack 01"],
      ["BK104", "978-0134685991", "Effective Java (3rd Edition)", "Joshua Bloch", "Computer Engineering", 9, 12, "A2-Rack 08"],
      ["BK105", "978-0132350884", "Clean Code: A Handbook of Agile Software Craftsmanship", "Robert C. Martin", "Software Engineering", 6, 8, "B1-Rack 03"],
      ["BK106", "978-0136042594", "Artificial Intelligence: A Modern Approach", "Stuart Russell, Peter Norvig", "AI & Machine Learning", 7, 10, "C1-Rack 05"],
      ["BK107", "978-0132151009", "Computer Graphics with OpenGL (4th Edition)", "Donald Hearn, M. Pauline Baker", "Information Technology", 4, 8, "B2-Rack 02"],
      ["BK108", "978-0133594140", "Computer Networks (5th Edition)", "Andrew S. Tanenbaum, David J. Wetherall", "Information Technology", 11, 15, "B3-Rack 06"],
    ];
    for (const b of INITIAL_BOOKS) insertBook.run(...b);
  }

  const issuedCount = db.prepare("SELECT COUNT(*) AS cnt FROM library_issued_books").get().cnt;
  if (issuedCount === 0) {
    const insertIssued = db.prepare(`
      INSERT INTO library_issued_books (enrollment, book_id, title, author, category, isbn, issue_date, due_date, return_date, status, fine)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertIssued.run("240090116038", "BK101", "Database System Concepts (7th Edition)", "Abraham Silberschatz", "Information Technology", "978-0073523323", "05 Dec 2026", "05 Jan 2027", null, "Issued", "₹0.00");
    insertIssued.run("240090116038", "BK107", "Computer Graphics with OpenGL (4th Edition)", "Donald Hearn", "Information Technology", "978-0132151009", "10 Dec 2026", "10 Jan 2027", null, "Issued", "₹0.00");
    insertIssued.run("240090116038", "BK103", "Introduction to Algorithms (CLRS 3rd Edition)", "Thomas H. Cormen", "Information Technology", "978-0262033848", "15 May 2026", "05 Jun 2026", "04 Jun 2026", "Returned", "₹0.00");
  }
}

export function getStudentPortalDb() {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    ensureInitialized(dbInstance);
  }
  return dbInstance;
}

export function getTodayTimetableForStudent({ department = "Information Technology", semester = 5, weekday }) {
  const db = getStudentPortalDb();
  const resolvedWeekday =
    weekday ||
    new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date());

  const parsedSem = typeof semester === "number"
    ? semester
    : parseInt(String(semester).replace(/\D/g, ""), 10) || 5;

  const rows = db
    .prepare(`
      SELECT id, weekday, time_slot AS timeSlot, start_minutes AS startMinutes,
             end_minutes AS endMinutes, subject, faculty, room
      FROM student_timetable
      WHERE lower(department) = lower(?)
        AND semester = ?
        AND lower(weekday) = lower(?)
      ORDER BY start_minutes ASC, id ASC
    `)
    .all(String(department).trim(), parsedSem, String(resolvedWeekday).trim());

  return {
    weekday: resolvedWeekday,
    classes: rows,
  };
}

export function getUpcomingEventsForStudent({ department = "All", todayIso }) {
  const db = getStudentPortalDb();
  const cutoffIso = /^\d{4}-\d{2}-\d{2}$/.test(String(todayIso || ""))
    ? String(todayIso)
    : formatLocalIsoDate(new Date());

  const rows = db
    .prepare(`
      SELECT id, title, event_date AS eventDate, category, color, department, venue
      FROM campus_events
      WHERE event_date >= ?
        AND (lower(department) = 'all' OR lower(department) = lower(?))
      ORDER BY event_date ASC, id ASC
    `)
    .all(cutoffIso, String(department || "All").trim());

  return rows;
}

function hashEmailOtp(otpCode, newEmail) {
  return crypto
    .createHash("sha256")
    .update(`${String(newEmail).trim().toLowerCase()}:${String(otpCode).trim()}`)
    .digest("hex");
}

export function createEmailChangeOtpSession({ userId, enrollment, newEmail }) {
  const db = getStudentPortalDb();
  const cleanUserId = String(userId);
  const cleanEmail = String(newEmail).trim().toLowerCase();
  const now = Date.now();
  const existing = db
    .prepare("SELECT * FROM email_change_otps WHERE user_id = ?")
    .get(cleanUserId);

  const WINDOW_MS = 15 * 60 * 1000;
  const COOLDOWN_MS = 30 * 1000;
  let requestCount = 1;
  let windowStartAt = now;

  if (existing) {
    const elapsedSinceLast = now - Number(existing.last_sent_at || 0);
    if (elapsedSinceLast < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - elapsedSinceLast) / 1000);
      return {
        allowed: false,
        retryAfterSeconds: waitSec,
        message: `Please wait ${waitSec} seconds before requesting another OTP.`,
      };
    }

    if (now - Number(existing.window_start_at || 0) < WINDOW_MS) {
      requestCount = Number(existing.request_count || 0) + 1;
      windowStartAt = Number(existing.window_start_at);
      if (requestCount > 5) {
        const retryMin = Math.ceil(
          (Number(existing.window_start_at) + WINDOW_MS - now) / 60000
        );
        return {
          allowed: false,
          retryAfterSeconds: retryMin * 60,
          message: `Too many OTP requests. Please try again in ${retryMin} minute(s).`,
        };
      }
    }
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashEmailOtp(otpCode, cleanEmail);
  const expiresAt = now + 10 * 60 * 1000;

  db.prepare(`
    INSERT INTO email_change_otps (
      user_id, enrollment, new_email, otp_hash, expires_at, attempts, last_sent_at, request_count, window_start_at
    ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      enrollment = excluded.enrollment,
      new_email = excluded.new_email,
      otp_hash = excluded.otp_hash,
      expires_at = excluded.expires_at,
      attempts = 0,
      last_sent_at = excluded.last_sent_at,
      request_count = excluded.request_count,
      window_start_at = excluded.window_start_at
  `).run(
    cleanUserId,
    String(enrollment),
    cleanEmail,
    otpHash,
    expiresAt,
    now,
    requestCount,
    windowStartAt
  );

  return { allowed: true, otpCode, expiresAt };
}

export function verifyAndConsumeEmailChangeOtp({ userId, newEmail, otpCode }) {
  const db = getStudentPortalDb();
  const cleanUserId = String(userId);
  const cleanEmail = String(newEmail).trim().toLowerCase();
  const cleanOtp = String(otpCode || "").trim();
  const now = Date.now();

  const record = db
    .prepare("SELECT * FROM email_change_otps WHERE user_id = ?")
    .get(cleanUserId);

  if (!record || record.new_email !== cleanEmail) {
    return {
      valid: false,
      message: "No active OTP verification request found for this email. Please request a new OTP.",
    };
  }

  if (Number(record.expires_at) <= now) {
    db.prepare("DELETE FROM email_change_otps WHERE user_id = ?").run(cleanUserId);
    return {
      valid: false,
      message: "OTP has expired. Please request a new verification code.",
    };
  }

  if (Number(record.attempts) >= 5) {
    db.prepare("DELETE FROM email_change_otps WHERE user_id = ?").run(cleanUserId);
    return {
      valid: false,
      message: "Too many incorrect OTP attempts. Please request a new OTP.",
    };
  }

  const candidateHash = Buffer.from(hashEmailOtp(cleanOtp, cleanEmail), "hex");
  const expectedHash = Buffer.from(record.otp_hash, "hex");
  const isMatch =
    candidateHash.length === expectedHash.length &&
    crypto.timingSafeEqual(candidateHash, expectedHash);

  if (!isMatch) {
    const nextAttempts = Number(record.attempts) + 1;
    db.prepare("UPDATE email_change_otps SET attempts = ? WHERE user_id = ?").run(
      nextAttempts,
      cleanUserId
    );
    const remaining = Math.max(0, 5 - nextAttempts);
    return {
      valid: false,
      message:
        remaining > 0
          ? `Incorrect OTP code. ${remaining} attempt(s) remaining.`
          : "Too many incorrect OTP attempts. Please request a new OTP.",
    };
  }

  db.prepare("DELETE FROM email_change_otps WHERE user_id = ?").run(cleanUserId);
  return { valid: true, verifiedEmail: cleanEmail };
}

const COURSE_META_DEFAULTS = {
  "3150710": {
    description:
      "Focuses on advanced relational database architecture, query optimization, indexing, concurrency control, distributed databases, and NoSQL storage models.",
    syllabus_path: "/syllabus/ADBMS.pdf",
  },
  "3150711": {
    description:
      "Covers modern full-stack web application engineering with HTML5, responsive CSS3, JavaScript, React components, REST APIs, and database integration.",
    syllabus_path: "/syllabus/WAD.pdf",
  },
  "3150709": {
    description:
      "Explores 2D and 3D computer graphics pipelines, scan conversion, geometric transformations, clipping, projections, shading, and OpenGL rendering.",
    syllabus_path: "/syllabus/CG.pdf",
  },
  "3150703": {
    description:
      "Studies asymptotic complexity, divide-and-conquer, greedy strategies, dynamic programming, backtracking, branch-and-bound, and NP-completeness.",
    syllabus_path: "/syllabus/AAD.pdf",
  },
  "3150712": {
    description:
      "Examines OSI/TCP-IP networking layers, routing protocols, socket programming, cryptographic primitives, and enterprise network defense.",
    syllabus_path: null,
  },
  "3150720": {
    description:
      "Introduces engineering design principles, system modeling, technical drafting standards, and user-centered design verification.",
    syllabus_path: null,
  },
  "3160704": {
    description:
      "Studies finite automata, regular expressions, context-free grammars, pushdown automata, Turing machines, and decidability theory.",
    syllabus_path: null,
  },
  "3160715": {
    description:
      "Covers multidimensional OLAP cubes, ETL pipelines, association rule mining, classification, clustering, and predictive data warehousing.",
    syllabus_path: null,
  },
  "3130702": {
    description:
      "Covers linear and non-linear data structures including stacks, queues, linked lists, trees, balanced BSTs, heaps, graphs, and hashing.",
    syllabus_path: null,
  },
  "3130703": {
    description:
      "Introduces ER modeling, relational algebra, SQL programming, functional dependencies, normalization, and ACID transaction concepts.",
    syllabus_path: null,
  },
};

export function resolvePublicFileIfExists(relativeWebPath) {
  if (!relativeWebPath || typeof relativeWebPath !== "string") return null;
  const cleanRel = relativeWebPath.replace(/^\/+/, "");
  if (cleanRel.startsWith("uploads/")) {
    const fileName = cleanRel.slice("uploads/".length);
    const fullUpload = path.resolve(SERVER_UPLOADS_DIR, fileName);
    if (
      fullUpload.startsWith(SERVER_UPLOADS_DIR) &&
      fs.existsSync(fullUpload) &&
      fs.statSync(fullUpload).isFile()
    ) {
      return `/${cleanRel}`;
    }
    return null;
  }

  const fullPublic = path.resolve(CLIENT_PUBLIC_DIR, cleanRel);
  if (
    fullPublic.startsWith(CLIENT_PUBLIC_DIR) &&
    fs.existsSync(fullPublic) &&
    fs.statSync(fullPublic).isFile()
  ) {
    return `/${cleanRel}`;
  }
  return null;
}

export function getCourseCatalogMeta(course) {
  const db = getStudentPortalDb();
  const code = String(course?.code || "").trim();
  let row = db
    .prepare("SELECT * FROM course_catalog_meta WHERE course_code = ?")
    .get(code);

  if (!row && code) {
    const preset = COURSE_META_DEFAULTS[code];
    const desc =
      preset?.description ||
      `${course.name || "This course"} (${code}) covers core theoretical foundations, laboratory implementations, and GTU semester examination outcomes for ${course.department_name || course.department || "Engineering"}.`;
    const syl = preset?.syllabus_path || null;
    db.prepare(
      "INSERT OR IGNORE INTO course_catalog_meta (course_code, description, syllabus_path) VALUES (?, ?, ?)"
    ).run(code, desc, syl);
    row = { course_code: code, description: desc, syllabus_path: syl };
  }

  const verifiedSyllabus = resolvePublicFileIfExists(row?.syllabus_path);
  return {
    description:
      row?.description ||
      `${course?.name || "Course"} curriculum and laboratory coursework.`,
    syllabusUrl: verifiedSyllabus,
    hasSyllabus: Boolean(verifiedSyllabus),
  };
}

function deterministicSeedInt(seedStr, mod) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return hash % mod;
}

function calculateGrade(pct) {
  if (pct >= 85) return "AA";
  if (pct >= 75) return "AB";
  if (pct >= 65) return "BB";
  if (pct >= 55) return "BC";
  if (pct >= 45) return "CC";
  return "FF";
}

export function getStudentMarksForCourse(enrollment, courseCode) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment);
  const cleanCode = String(courseCode);

  let row = db
    .prepare(
      "SELECT * FROM student_course_marks WHERE enrollment = ? AND course_code = ?"
    )
    .get(cleanEnr, cleanCode);

  if (!row) {
    const seed = `${cleanEnr}:${cleanCode}`;
    const cia1 = 14 + deterministicSeedInt(`${seed}:c1`, 7); // 14..20
    const cia2 = 14 + deterministicSeedInt(`${seed}:c2`, 7); // 14..20
    const practical = 22 + deterministicSeedInt(`${seed}:pr`, 9); // 22..30
    const attendance_marks = 3 + deterministicSeedInt(`${seed}:at`, 3); // 3..5

    db.prepare(`
      INSERT OR IGNORE INTO student_course_marks (
        enrollment, course_code, cia1, cia1_max, cia2, cia2_max, practical, practical_max, attendance_marks, attendance_max
      ) VALUES (?, ?, ?, 20, ?, 20, ?, 30, ?, 5)
    `).run(cleanEnr, cleanCode, cia1, cia2, practical, attendance_marks);

    row = db
      .prepare(
        "SELECT * FROM student_course_marks WHERE enrollment = ? AND course_code = ?"
      )
      .get(cleanEnr, cleanCode);
  }

  const totalObtained =
    row.cia1 + row.cia2 + row.practical + row.attendance_marks;
  const totalMax =
    row.cia1_max + row.cia2_max + row.practical_max + row.attendance_max;
  const internalObtained = row.cia1 + row.cia2;
  const internalMax = row.cia1_max + row.cia2_max;
  const pct = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;

  return {
    cia1: { obtained: row.cia1, max: row.cia1_max },
    cia2: { obtained: row.cia2, max: row.cia2_max },
    practical: { obtained: row.practical, max: row.practical_max },
    attendanceMarks: { obtained: row.attendance_marks, max: row.attendance_max },
    internalSummary: `${internalObtained} / ${internalMax}`,
    totalSummary: `${totalObtained} / ${totalMax}`,
    totalObtained,
    totalMax,
    percentage: pct,
    grade: calculateGrade(pct),
  };
}

export function getOrSeedSubjectAttendance(enrollment, courses) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment);

  const existing = db
    .prepare("SELECT * FROM student_subject_attendance WHERE enrollment = ?")
    .all(cleanEnr);

  if (existing.length === 0 && Array.isArray(courses) && courses.length > 0) {
    const insert = db.prepare(`
      INSERT OR IGNORE INTO student_subject_attendance (
        enrollment, course_code, course_name, attended, total
      ) VALUES (?, ?, ?, ?, ?)
    `);

    courses.forEach((crs, idx) => {
      const code = String(crs.code || crs.id);
      const total = Number(crs.total_lectures) || 30;
      const seed = deterministicSeedInt(`${cleanEnr}:${code}:att`, 12);
      // Produce varied realistic attendance (with idx === 2 or 3 dipping near/below 75% for realistic warning demo)
      const attended =
        idx === 2
          ? Math.max(0, Math.round(total * 0.7))
          : Math.min(total, Math.round(total * (0.78 + seed * 0.015)));
      insert.run(cleanEnr, code, crs.name, attended, total);
    });
  }

  return db
    .prepare(
      "SELECT course_code AS code, course_name AS name, attended, total FROM student_subject_attendance WHERE enrollment = ?"
    )
    .all(cleanEnr);
}

const WEEKDAYS_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function getWeeklyTimetableForStudent({
  department = "Information Technology",
  semester = 5,
}) {
  const db = getStudentPortalDb();
  const parsedSem =
    typeof semester === "number"
      ? semester
      : parseInt(String(semester).replace(/\D/g, ""), 10) || 5;

  const rows = db
    .prepare(`
      SELECT id, weekday, time_slot AS time, start_minutes AS startMinutes,
             end_minutes AS endMinutes, subject, faculty, room
      FROM student_timetable
      WHERE lower(department) = lower(?)
        AND semester = ?
      ORDER BY start_minutes ASC, id ASC
    `)
    .all(String(department).trim(), parsedSem);

  const grouped = new Map(WEEKDAYS_ORDER.map((d) => [d, []]));
  for (const row of rows) {
    if (grouped.has(row.weekday)) {
      grouped.get(row.weekday).push(row);
    }
  }

  return WEEKDAYS_ORDER.map((day) => ({
    day,
    classes: grouped.get(day) || [],
  }));
}

const DEFAULT_SEMESTER_SUBJECTS = {
  5: [
    { code: "3150710", subject: "Advanced Database Management System", credits: 5 },
    { code: "3150711", subject: "Web Application Development", credits: 5 },
    { code: "3150709", subject: "Computer Graphics", credits: 4 },
    { code: "3150713", subject: "Data Science Fundamentals", credits: 4 },
    { code: "3150703", subject: "Algorithm Analysis and Design", credits: 4 },
  ],
  4: [
    { code: "3140705", subject: "Object Oriented Programming using Java", credits: 5 },
    { code: "3140707", subject: "Operating Systems Architecture", credits: 5 },
    { code: "3140708", subject: "Discrete Mathematics", credits: 4 },
    { code: "3140709", subject: "Principles of Economics & Management", credits: 3 },
  ],
  3: [
    { code: "3130702", subject: "Data Structures & Applications", credits: 5 },
    { code: "3130703", subject: "Database Management Systems", credits: 5 },
    { code: "3130704", subject: "Digital Fundamentals", credits: 4 },
    { code: "3130701", subject: "Effective Technical Communication", credits: 3 },
  ],
};

function scoreToGtuGrade(total) {
  if (total >= 85) return { grade: "AA", point: 10 };
  if (total >= 75) return { grade: "AB", point: 9 };
  if (total >= 65) return { grade: "BB", point: 8 };
  if (total >= 55) return { grade: "BC", point: 7 };
  if (total >= 45) return { grade: "CC", point: 6 };
  return { grade: "FF", point: 0 };
}

export function getOrSeedStudentResults({
  enrollment,
  department,
  currentSemester = 5,
  pgExamRows = [],
}) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment);
  const parsedCurrentSem =
    parseInt(String(currentSemester).replace(/\D/g, ""), 10) || 5;

  const targetSemesters = [parsedCurrentSem, parsedCurrentSem - 1, parsedCurrentSem - 2]
    .filter((s) => s >= 1)
    .slice(0, 3);

  const existing = db
    .prepare(
      "SELECT * FROM student_semester_results WHERE enrollment = ? ORDER BY semester DESC"
    )
    .all(cleanEnr);

  if (existing.length === 0) {
    const insert = db.prepare(`
      INSERT OR IGNORE INTO student_semester_results (
        enrollment, semester, department, exam_session, spi, cpi, result_status, subjects_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    targetSemesters.forEach((sem, semOffset) => {
      const pgMatch = pgExamRows.find((r) => Number(r.semester) === sem);
      const baseList =
        DEFAULT_SEMESTER_SUBJECTS[sem] || DEFAULT_SEMESTER_SUBJECTS[5];

      const subjects = baseList.map((subj, idx) => {
        const seed = `${cleanEnr}:${sem}:${subj.code}`;
        const internal = 20 + deterministicSeedInt(`${seed}:int`, 9); // 20..28 / 30
        const external = 46 + deterministicSeedInt(`${seed}:ext`, 21); // 46..66 / 70
        const total = internal + external;
        const { grade, point } = scoreToGtuGrade(total);
        return {
          code: subj.code,
          subject: subj.subject,
          internal,
          external,
          total,
          grade,
          gradePoint: point,
          credits: subj.credits,
          ...(idx === -1 ? {} : {}),
        };
      });

      const totalCredits = subjects.reduce((s, x) => s + x.credits, 0);
      const weightedPoints = subjects.reduce(
        (s, x) => s + x.gradePoint * x.credits,
        0
      );
      const computedSpi =
        pgMatch?.spi !== undefined
          ? Number(pgMatch.spi)
          : Number((totalCredits > 0 ? weightedPoints / totalCredits : 0).toFixed(2));
      const computedCpi =
        pgMatch?.cpi !== undefined
          ? Number(pgMatch.cpi)
          : Number(Math.max(0, computedSpi - 0.15 * semOffset).toFixed(2));
      const examSession =
        pgMatch?.exam_session ||
        (sem % 2 === 1 ? `Winter ${2026 - Math.floor(semOffset / 2)}` : `Summer 2026`);
      const allPassed = subjects.every((s) => s.grade !== "FF");
      const status =
        pgMatch?.status ||
        (allPassed
          ? computedSpi >= 8.5
            ? "PASS WITH DISTINCTION"
            : "PASS"
          : "FAIL");

      insert.run(
        cleanEnr,
        sem,
        String(department || "Information Technology"),
        examSession,
        computedSpi,
        computedCpi,
        status,
        JSON.stringify(subjects)
      );
    });
  }

  const rows = db
    .prepare(
      "SELECT * FROM student_semester_results WHERE enrollment = ? ORDER BY semester DESC"
    )
    .all(cleanEnr);

  return rows.map((row) => {
    const subjects = JSON.parse(row.subjects_json || "[]");
    const pgMatch = pgExamRows.find((r) => Number(r.semester) === row.semester);
    const totalCredits = subjects.reduce(
      (sum, s) => sum + (Number(s.credits) || 0),
      0
    );
    const earnedCredits = subjects
      .filter((s) => s.grade !== "FF")
      .reduce((sum, s) => sum + (Number(s.credits) || 0), 0);

    return {
      semesterNumber: row.semester,
      semester: `Semester ${row.semester}`,
      department: row.department,
      examDate: pgMatch?.exam_session || row.exam_session,
      spi:
        pgMatch?.spi !== undefined
          ? Number(pgMatch.spi).toFixed(2)
          : Number(row.spi).toFixed(2),
      cpi:
        pgMatch?.cpi !== undefined
          ? Number(pgMatch.cpi).toFixed(2)
          : Number(row.cpi).toFixed(2),
      result: pgMatch?.status || row.result_status,
      totalCredits,
      earnedCredits,
      creditsClearedPct:
        totalCredits > 0 ? Math.round((earnedCredits / totalCredits) * 100) : 0,
      subjects,
    };
  });
}

export function getStudentNotificationSettings({ userId, enrollment }) {
  const db = getStudentPortalDb();
  const cleanUid = String(userId);
  let row = db
    .prepare("SELECT * FROM student_settings WHERE user_id = ?")
    .get(cleanUid);

  if (!row) {
    db.prepare(`
      INSERT OR IGNORE INTO student_settings (
        user_id, enrollment, exam_alerts, assignment_alerts, fee_alerts
      ) VALUES (?, ?, 1, 1, 1)
    `).run(cleanUid, String(enrollment));
    row = db
      .prepare("SELECT * FROM student_settings WHERE user_id = ?")
      .get(cleanUid);
  }

  return {
    examAlerts: Boolean(row?.exam_alerts ?? 1),
    assignmentAlerts: Boolean(row?.assignment_alerts ?? 1),
    feeAlerts: Boolean(row?.fee_alerts ?? 1),
  };
}

export function updateStudentNotificationSettings({
  userId,
  enrollment,
  examAlerts,
  assignmentAlerts,
  feeAlerts,
}) {
  const db = getStudentPortalDb();
  const cleanUid = String(userId);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO student_settings (
      user_id, enrollment, exam_alerts, assignment_alerts, fee_alerts, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      exam_alerts = excluded.exam_alerts,
      assignment_alerts = excluded.assignment_alerts,
      fee_alerts = excluded.fee_alerts,
      updated_at = excluded.updated_at
  `).run(
    cleanUid,
    String(enrollment),
    examAlerts ? 1 : 0,
    assignmentAlerts ? 1 : 0,
    feeAlerts ? 1 : 0,
    now
  );

  return getStudentNotificationSettings({ userId: cleanUid, enrollment });
}

function getActiveIssuedCountsByBookMap(db) {
  const rows = db
    .prepare(
      "SELECT book_id, COUNT(*) AS cnt FROM library_issued_books WHERE status = 'Issued' GROUP BY book_id"
    )
    .all();
  const map = new Map();
  for (const r of rows) {
    map.set(String(r.book_id), Number(r.cnt) || 0);
  }
  return map;
}

function formatLibraryDisplayDate(dateObj) {
  return dateObj.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getStudentLibraryData(enrollment) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment);
  const issuedByBook = getActiveIssuedCountsByBookMap(db);

  const books = db
    .prepare(`
      SELECT id, isbn, title, author, category,
             total_copies AS totalCopies,
             shelf
      FROM library_books
      WHERE COALESCE(is_archived, 0) = 0
      ORDER BY id ASC
    `)
    .all()
    .map((b) => {
      const totalCopies = Number(b.totalCopies) || 0;
      const issuedCount = issuedByBook.get(String(b.id)) || 0;
      const copiesAvailable = Math.max(0, totalCopies - issuedCount);
      return {
        ...b,
        totalCopies,
        issuedCount,
        copiesAvailable,
      };
    });

  const issuedBooks = db
    .prepare(`
      SELECT id, book_id AS bookId, title, author, category, isbn,
             issue_date AS issueDate, due_date AS dueDate,
             return_date AS returnDate, status, fine
      FROM library_issued_books
      WHERE enrollment = ?
      ORDER BY id DESC
    `)
    .all(cleanEnr);

  const reservations = db
    .prepare(`
      SELECT r.id, r.book_id AS bookId, r.reserved_at AS reservedAt, r.status,
             b.title, b.isbn, b.shelf
      FROM library_reservations r
      JOIN library_books b ON b.id = r.book_id
      WHERE r.enrollment = ? AND r.status = 'Reserved'
      ORDER BY r.id DESC
    `)
    .all(cleanEnr);

  const reservedSet = new Set(reservations.map((r) => r.bookId));
  const activeIssuedSet = new Set(
    issuedBooks.filter((b) => b.status === "Issued").map((b) => b.bookId)
  );

  const catalog = books.map((b) => ({
    ...b,
    isReserved: reservedSet.has(b.id),
    isCurrentlyIssued: activeIssuedSet.has(b.id),
  }));

  const issuedCount = issuedBooks.filter((b) => b.status === "Issued").length;
  const returnedCount = issuedBooks.filter(
    (b) => b.status === "Returned"
  ).length;
  const reservedCount = reservations.length;

  return {
    stats: {
      issuedCount,
      reservedCount,
      returnedCount,
    },
    catalog,
    issuedBooks,
    reservations,
  };
}

export function reserveLibraryBookForStudent({ enrollment, bookId }) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment);
  const cleanBookId = String(bookId || "").trim();

  const book = db
    .prepare("SELECT * FROM library_books WHERE id = ? AND COALESCE(is_archived, 0) = 0")
    .get(cleanBookId);
  if (!book) {
    return { status: 404, success: false, message: "Book not found or archived in catalog." };
  }

  const alreadyReserved = db
    .prepare(
      "SELECT id FROM library_reservations WHERE enrollment = ? AND book_id = ? AND status = 'Reserved'"
    )
    .get(cleanEnr, cleanBookId);
  if (alreadyReserved) {
    return {
      status: 409,
      success: false,
      message: `You have already reserved "${book.title}".`,
    };
  }

  const alreadyIssued = db
    .prepare(
      "SELECT id FROM library_issued_books WHERE enrollment = ? AND book_id = ? AND status = 'Issued'"
    )
    .get(cleanEnr, cleanBookId);
  if (alreadyIssued) {
    return {
      status: 409,
      success: false,
      message: `You already have "${book.title}" currently issued.`,
    };
  }

  const activeIssued = db
    .prepare("SELECT COUNT(*) AS cnt FROM library_issued_books WHERE book_id = ? AND status = 'Issued'")
    .get(cleanBookId).cnt;
  const availableCopies = Math.max(0, Number(book.total_copies) - Number(activeIssued));
  if (availableCopies <= 0) {
    return {
      status: 400,
      success: false,
      message: "No copies are currently available to reserve.",
    };
  }

  const reservedAt = new Date().toISOString();
  try {
    db.prepare(`
      INSERT INTO library_reservations (enrollment, book_id, reserved_at, status)
      VALUES (?, ?, ?, 'Reserved')
      ON CONFLICT(enrollment, book_id) DO UPDATE SET
        reserved_at = excluded.reserved_at,
        status = 'Reserved'
    `).run(cleanEnr, cleanBookId, reservedAt);
  } catch (err) {
    return {
      status: 409,
      success: false,
      message: err.message || `Could not reserve "${book.title}".`,
    };
  }

  return {
    status: 200,
    success: true,
    message: `Reserved "${book.title}" successfully for your enrollment.`,
    reservation: {
      bookId: cleanBookId,
      title: book.title,
      reservedAt,
      status: "Reserved",
    },
  };
}

export function getAdminLibraryOverview() {
  const db = getStudentPortalDb();
  const issuedByBook = getActiveIssuedCountsByBookMap(db);

  const books = db
    .prepare(`
      SELECT id, isbn, title, author, category AS department,
             total_copies AS total, shelf,
             COALESCE(is_archived, 0) AS isArchived,
             archived_at AS archivedAt
      FROM library_books
      ORDER BY COALESCE(is_archived, 0) ASC, id ASC
    `)
    .all()
    .map((b) => {
      const total = Number(b.total) || 0;
      const issued = issuedByBook.get(String(b.id)) || 0;
      const available = Math.max(0, total - issued);
      return {
        id: b.id,
        isbn: b.isbn || "",
        title: b.title,
        author: b.author,
        department: b.department,
        total,
        issued,
        available,
        shelf: b.shelf,
        isArchived: Boolean(b.isArchived),
        archivedAt: b.archivedAt || "",
      };
    });

  const issuedRecords = db
    .prepare(`
      SELECT id, enrollment, student_name AS studentName,
             book_id AS bookId, title AS bookTitle,
             issue_date AS issueDate, due_date AS dueDate,
             due_date_iso AS dueDateIso, return_date AS returnDate,
             status, fine
      FROM library_issued_books
      ORDER BY CASE WHEN status = 'Issued' THEN 0 ELSE 1 END ASC, id DESC
    `)
    .all();

  const activeBooks = books.filter((b) => !b.isArchived);
  const totalCopies = activeBooks.reduce((acc, b) => acc + b.total, 0);
  const issuedCopies = activeBooks.reduce((acc, b) => acc + b.issued, 0);
  const availableCopies = activeBooks.reduce((acc, b) => acc + b.available, 0);

  return {
    books,
    issuedRecords,
    summary: {
      totalTitles: activeBooks.length,
      archivedTitles: books.length - activeBooks.length,
      totalCopies,
      availableCopies,
      issuedCopies,
    },
  };
}

export function createAdminLibraryBook({ title, author, isbn = "", department, total, shelf }) {
  const db = getStudentPortalDb();
  const cleanTitle = String(title || "").trim();
  const cleanAuthor = String(author || "").trim();
  const cleanIsbn = String(isbn || "").trim();
  const cleanDept = String(department || "").trim();
  const cleanShelf = String(shelf || "A1-Rack 01").trim() || "A1-Rack 01";
  const totalNum = parseInt(total, 10);

  if (!cleanTitle || !cleanAuthor) {
    return { ok: false, status: 400, message: "Book title and author are required." };
  }
  if (!cleanDept) {
    return { ok: false, status: 400, message: "Department / category is required." };
  }
  if (!Number.isFinite(totalNum) || totalNum < 1) {
    return { ok: false, status: 400, message: "Total copies must be at least 1." };
  }

  // Generate sequential Book ID strictly on server (never client-controlled)
  const existingIds = db.prepare("SELECT id FROM library_books").all().map((r) => String(r.id));
  let maxNum = 100;
  for (const eid of existingIds) {
    const m = eid.match(/^BK(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const serverBookId = `BK${maxNum + 1}`;

  db.prepare(`
    INSERT INTO library_books (id, isbn, title, author, category, copies_available, total_copies, shelf, is_archived, archived_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '')
  `).run(serverBookId, cleanIsbn, cleanTitle, cleanAuthor, cleanDept, totalNum, totalNum, cleanShelf);

  return {
    ok: true,
    book: {
      id: serverBookId,
      isbn: cleanIsbn,
      title: cleanTitle,
      author: cleanAuthor,
      department: cleanDept,
      total: totalNum,
      issued: 0,
      available: totalNum,
      shelf: cleanShelf,
      isArchived: false,
    },
  };
}

export function updateAdminLibraryBook({ id, title, author, isbn, department, total, shelf, isArchived }) {
  const db = getStudentPortalDb();
  const cleanId = String(id || "").trim();
  const existing = db.prepare("SELECT * FROM library_books WHERE id = ?").get(cleanId);
  if (!existing) {
    return { ok: false, status: 404, message: `Book ${cleanId} not found.` };
  }

  const issuedCount = Number(
    db
      .prepare("SELECT COUNT(*) AS cnt FROM library_issued_books WHERE book_id = ? AND status = 'Issued'")
      .get(cleanId).cnt
  );

  const nextTitle = title !== undefined ? String(title).trim() : existing.title;
  const nextAuthor = author !== undefined ? String(author).trim() : existing.author;
  const nextIsbn = isbn !== undefined ? String(isbn).trim() : existing.isbn;
  const nextDept = department !== undefined ? String(department).trim() : existing.category;
  const nextShelf = shelf !== undefined ? String(shelf).trim() : existing.shelf;
  const nextTotal = total !== undefined ? parseInt(total, 10) : Number(existing.total_copies);

  if (!nextTitle || !nextAuthor) {
    return { ok: false, status: 400, message: "Book title and author are required." };
  }
  if (!Number.isFinite(nextTotal) || nextTotal < 1) {
    return { ok: false, status: 400, message: "Total copies must be at least 1." };
  }
  if (nextTotal < issuedCount) {
    return {
      ok: false,
      status: 400,
      message: `Total copies (${nextTotal}) cannot be below currently issued copies (${issuedCount}).`,
    };
  }

  const archiveFlag =
    isArchived !== undefined ? Boolean(isArchived) : Boolean(existing.is_archived);
  if (archiveFlag && issuedCount > 0) {
    return {
      ok: false,
      status: 400,
      message: `Cannot archive "${nextTitle}" while ${issuedCount} copy/copies are still issued to students.`,
    };
  }

  const nextAvailable = nextTotal - issuedCount;
  const archivedAt = archiveFlag ? existing.archived_at || new Date().toISOString() : "";

  db.prepare(`
    UPDATE library_books
    SET title = ?, author = ?, isbn = ?, category = ?,
        total_copies = ?, copies_available = ?, shelf = ?,
        is_archived = ?, archived_at = ?
    WHERE id = ?
  `).run(
    nextTitle,
    nextAuthor,
    nextIsbn,
    nextDept,
    nextTotal,
    nextAvailable,
    nextShelf,
    archiveFlag ? 1 : 0,
    archivedAt,
    cleanId
  );

  return {
    ok: true,
    book: {
      id: cleanId,
      isbn: nextIsbn,
      title: nextTitle,
      author: nextAuthor,
      department: nextDept,
      total: nextTotal,
      issued: issuedCount,
      available: nextAvailable,
      shelf: nextShelf,
      isArchived: archiveFlag,
      archivedAt,
    },
  };
}

export function archiveAdminLibraryBook(id) {
  const db = getStudentPortalDb();
  const cleanId = String(id || "").trim();
  const existing = db.prepare("SELECT * FROM library_books WHERE id = ?").get(cleanId);
  if (!existing) {
    return { ok: false, status: 404, message: `Book ${cleanId} not found.` };
  }
  if (existing.is_archived) {
    return { ok: false, status: 400, message: `Book "${existing.title}" is already archived.` };
  }

  const issuedCount = Number(
    db
      .prepare("SELECT COUNT(*) AS cnt FROM library_issued_books WHERE book_id = ? AND status = 'Issued'")
      .get(cleanId).cnt
  );
  if (issuedCount > 0) {
    return {
      ok: false,
      status: 400,
      message: `Cannot archive "${existing.title}" while ${issuedCount} copy/copies are currently issued to students.`,
    };
  }

  const archivedAt = new Date().toISOString();
  db.prepare(
    "UPDATE library_books SET is_archived = 1, archived_at = ? WHERE id = ?"
  ).run(archivedAt, cleanId);

  return {
    ok: true,
    book: { id: cleanId, title: existing.title, archivedAt },
  };
}

export function issueBookToStudentInSqlite({ bookId, enrollment, studentName = "", dueDateIso }) {
  const db = getStudentPortalDb();
  const cleanBookId = String(bookId || "").trim();
  const cleanEnr = String(enrollment || "").trim();

  if (!cleanBookId || !cleanEnr) {
    return { ok: false, status: 400, message: "Book and student enrollment are required." };
  }

  const book = db.prepare("SELECT * FROM library_books WHERE id = ?").get(cleanBookId);
  if (!book || book.is_archived) {
    return { ok: false, status: 404, message: "Selected book does not exist or is archived." };
  }

  const activeIssue = db
    .prepare("SELECT id FROM library_issued_books WHERE enrollment = ? AND book_id = ? AND status = 'Issued'")
    .get(cleanEnr, cleanBookId);
  if (activeIssue) {
    return {
      ok: false,
      status: 409,
      message: `Student ${cleanEnr} already has "${book.title}" issued.`,
    };
  }

  const issuedCount = Number(
    db
      .prepare("SELECT COUNT(*) AS cnt FROM library_issued_books WHERE book_id = ? AND status = 'Issued'")
      .get(cleanBookId).cnt
  );
  if (Number(book.total_copies) - issuedCount <= 0) {
    return {
      ok: false,
      status: 400,
      message: `No copies of "${book.title}" are available on shelves (${issuedCount}/${book.total_copies} issued).`,
    };
  }

  const now = new Date();
  const issueDateDisplay = formatLibraryDisplayDate(now);
  let dueObj = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
  if (dueDateIso && /^\d{4}-\d{2}-\d{2}$/.test(String(dueDateIso).trim())) {
    const parsed = new Date(`${String(dueDateIso).trim()}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      dueObj = parsed;
    }
  }
  const cleanDueIso = formatLocalIsoDate(dueObj);
  const dueDateDisplay = formatLibraryDisplayDate(dueObj);
  const newAvailable = Number(book.total_copies) - (issuedCount + 1);

  db.exec("BEGIN IMMEDIATE");
  try {
    const info = db
      .prepare(`
        INSERT INTO library_issued_books (
          enrollment, student_name, book_id, title, author, category, isbn,
          issue_date, due_date, due_date_iso, return_date, status, fine
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'Issued', '₹0.00')
      `)
      .run(
        cleanEnr,
        String(studentName || "").trim(),
        cleanBookId,
        book.title,
        book.author,
        book.category,
        book.isbn || "",
        issueDateDisplay,
        dueDateDisplay,
        cleanDueIso
      );

    db.prepare(
      "UPDATE library_books SET copies_available = ? WHERE id = ?"
    ).run(newAvailable, cleanBookId);

    db.prepare(
      "UPDATE library_reservations SET status = 'Fulfilled' WHERE enrollment = ? AND book_id = ? AND status = 'Reserved'"
    ).run(cleanEnr, cleanBookId);

    db.exec("COMMIT");
    return {
      ok: true,
      available: newAvailable,
      issuedRecord: {
        id: info.lastInsertRowid,
        enrollment: cleanEnr,
        studentName: String(studentName || "").trim(),
        bookId: cleanBookId,
        bookTitle: book.title,
        issueDate: issueDateDisplay,
        dueDate: dueDateDisplay,
        dueDateIso: cleanDueIso,
        status: "Issued",
        fine: "₹0.00",
      },
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function returnBookFromStudentInSqlite(issueId) {
  const db = getStudentPortalDb();
  const idNum = parseInt(issueId, 10);
  if (!Number.isFinite(idNum)) {
    return { ok: false, status: 400, message: "Invalid issue record ID." };
  }

  const issue = db.prepare("SELECT * FROM library_issued_books WHERE id = ?").get(idNum);
  if (!issue) {
    return { ok: false, status: 404, message: "Circulation issue record not found." };
  }
  if (issue.status !== "Issued") {
    return { ok: false, status: 400, message: "This book has already been marked returned." };
  }

  const today = new Date();
  const returnDateDisplay = formatLibraryDisplayDate(today);
  let fine = "₹0.00";
  if (issue.due_date_iso && /^\d{4}-\d{2}-\d{2}$/.test(issue.due_date_iso)) {
    const dueMs = new Date(`${issue.due_date_iso}T00:00:00`).getTime();
    const todayMs = new Date(`${formatLocalIsoDate(today)}T00:00:00`).getTime();
    const lateDays = Math.floor((todayMs - dueMs) / (24 * 60 * 60 * 1000));
    if (lateDays > 0) {
      fine = `₹${(lateDays * 5).toFixed(2)}`;
    }
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      "UPDATE library_issued_books SET status = 'Returned', return_date = ?, fine = ? WHERE id = ?"
    ).run(returnDateDisplay, fine, idNum);

    const book = db.prepare("SELECT total_copies FROM library_books WHERE id = ?").get(issue.book_id);
    const activeIssued = Number(
      db
        .prepare("SELECT COUNT(*) AS cnt FROM library_issued_books WHERE book_id = ? AND status = 'Issued'")
        .get(issue.book_id).cnt
    );
    const newAvailable = Math.max(0, Number(book?.total_copies || 0) - activeIssued);
    if (book) {
      db.prepare("UPDATE library_books SET copies_available = ? WHERE id = ?").run(
        newAvailable,
        issue.book_id
      );
    }

    db.exec("COMMIT");
    return {
      ok: true,
      bookId: issue.book_id,
      available: newAvailable,
      returnDate: returnDateDisplay,
      fine,
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getStudentNoticeBookmarkIds(enrollment) {
  const db = getStudentPortalDb();
  const rows = db
    .prepare("SELECT notice_id FROM student_notice_bookmarks WHERE enrollment = ?")
    .all(String(enrollment));
  return new Set(rows.map((r) => String(r.notice_id)));
}

export function toggleStudentNoticeBookmark({ enrollment, noticeId }) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment);
  const cleanNid = String(noticeId).trim();

  const exists = db
    .prepare(
      "SELECT 1 FROM student_notice_bookmarks WHERE enrollment = ? AND notice_id = ?"
    )
    .get(cleanEnr, cleanNid);

  if (exists) {
    db.prepare(
      "DELETE FROM student_notice_bookmarks WHERE enrollment = ? AND notice_id = ?"
    ).run(cleanEnr, cleanNid);
    return { bookmarked: false };
  }

  db.prepare(
    "INSERT INTO student_notice_bookmarks (enrollment, notice_id) VALUES (?, ?)"
  ).run(cleanEnr, cleanNid);
  return { bookmarked: true };
}

export function checkAndRecordAiRateLimit(userId, options = {}) {
  const db = getStudentPortalDb();
  const cleanUserId = String(userId || "").trim();
  const maxRequests = Number(options.maxRequests) || 15;
  const windowMs = Number(options.windowMs) || 5 * 60 * 1000;
  const cooldownMs = Number(options.cooldownMs ?? 1500);
  const now = Date.now();

  if (!cleanUserId) {
    return {
      allowed: false,
      retryAfterSeconds: 60,
      remaining: 0,
      message: "Authenticated user required.",
    };
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db
      .prepare(
        "SELECT window_start_at, request_count, last_request_at FROM ai_chat_rate_limits WHERE user_id = ?"
      )
      .get(cleanUserId);

    let windowStartAt = now;
    let requestCount = 1;

    if (existing) {
      const elapsedSinceLast = now - Number(existing.last_request_at || 0);
      if (cooldownMs > 0 && elapsedSinceLast < cooldownMs) {
        db.exec("COMMIT");
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((cooldownMs - elapsedSinceLast) / 1000)
        );
        return {
          allowed: false,
          retryAfterSeconds,
          remaining: Math.max(0, maxRequests - Number(existing.request_count || 0)),
          message: `Please wait ${retryAfterSeconds} second(s) before sending another message.`,
        };
      }

      const elapsedWindow = now - Number(existing.window_start_at || 0);
      if (elapsedWindow < windowMs) {
        windowStartAt = Number(existing.window_start_at);
        requestCount = Number(existing.request_count || 0) + 1;

        if (requestCount > maxRequests) {
          db.exec("COMMIT");
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((windowStartAt + windowMs - now) / 1000)
          );
          const retryMin = Math.ceil(retryAfterSeconds / 60);
          return {
            allowed: false,
            retryAfterSeconds,
            remaining: 0,
            message: `Rate limit reached (${maxRequests} AI requests per 5 minutes). Please try again in ${
              retryAfterSeconds < 60
                ? `${retryAfterSeconds} second(s)`
                : `${retryMin} minute(s)`
            }.`,
          };
        }
      }
    }

    db.prepare(`
      INSERT INTO ai_chat_rate_limits (user_id, window_start_at, request_count, last_request_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        window_start_at = excluded.window_start_at,
        request_count = excluded.request_count,
        last_request_at = excluded.last_request_at
    `).run(cleanUserId, windowStartAt, requestCount, now);

    db.exec("COMMIT");
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: Math.max(0, maxRequests - requestCount),
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function resetAiRateLimitForUser(userId) {
  const db = getStudentPortalDb();
  db.prepare("DELETE FROM ai_chat_rate_limits WHERE user_id = ?").run(
    String(userId || "").trim()
  );
}

export function getFacultyProfileExtras(facultyId) {
  const db = getStudentPortalDb();
  const cleanId = String(facultyId || "").trim();
  if (!cleanId) return null;
  const row = db
    .prepare(
      "SELECT faculty_id, office_hours, subjects, bio, funded_grants, memberships FROM faculty_profile_extras WHERE lower(faculty_id) = lower(?)"
    )
    .get(cleanId);
  if (!row) return null;
  return {
    officeHours: row.office_hours || "",
    subjects: row.subjects || "",
    bio: row.bio || "",
    fundedGrants: row.funded_grants || "",
    memberships: row.memberships || "",
  };
}

export function upsertFacultyProfileExtras(facultyId, extras = {}) {
  const db = getStudentPortalDb();
  const cleanId = String(facultyId || "").trim();
  if (!cleanId) return null;

  const existing = getFacultyProfileExtras(cleanId) || {
    officeHours: "",
    subjects: "",
    bio: "",
    fundedGrants: "",
    memberships: "",
  };

  const merged = {
    officeHours:
      extras.officeHours !== undefined ? String(extras.officeHours).trim() : existing.officeHours,
    subjects:
      extras.subjects !== undefined ? String(extras.subjects).trim() : existing.subjects,
    bio: extras.bio !== undefined ? String(extras.bio).trim() : existing.bio,
    fundedGrants:
      extras.fundedGrants !== undefined ? String(extras.fundedGrants).trim() : existing.fundedGrants,
    memberships:
      extras.memberships !== undefined ? String(extras.memberships).trim() : existing.memberships,
  };

  db.prepare(`
    INSERT INTO faculty_profile_extras (
      faculty_id, office_hours, subjects, bio, funded_grants, memberships, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(faculty_id) DO UPDATE SET
      office_hours = excluded.office_hours,
      subjects = excluded.subjects,
      bio = excluded.bio,
      funded_grants = excluded.funded_grants,
      memberships = excluded.memberships,
      updated_at = CURRENT_TIMESTAMP
  `).run(
    cleanId,
    merged.officeHours,
    merged.subjects,
    merged.bio,
    merged.fundedGrants,
    merged.memberships
  );

  return merged;
}

export function createCourseStudyMaterial(record) {
  const db = getStudentPortalDb();
  db.prepare(`
    INSERT INTO course_study_materials (
      material_id, course_code, course_name, title, category,
      original_filename, stored_filename, mime_type,
      file_size_bytes, file_size_label,
      uploaded_by_faculty_id, uploaded_by_name
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(record.materialId),
    String(record.courseCode),
    String(record.courseName || ""),
    String(record.title),
    String(record.category || "Lecture Notes"),
    String(record.originalFilename),
    String(record.storedFilename),
    String(record.mimeType || "application/octet-stream"),
    Number(record.fileSizeBytes) || 0,
    String(record.fileSizeLabel || "0 KB"),
    String(record.uploadedByFacultyId || ""),
    String(record.uploadedByName || "")
  );

  return getCourseStudyMaterialById(record.materialId);
}

function mapCourseMaterialRow(row) {
  if (!row) return null;
  const ext = path.extname(row.original_filename || "").replace(".", "").toUpperCase() || "FILE";
  return {
    id: row.material_id,
    materialId: row.material_id,
    courseCode: row.course_code,
    course: row.course_name || row.course_code,
    title: row.title,
    type: row.category,
    format: ext,
    fileName: row.original_filename,
    storedFilename: row.stored_filename,
    mimeType: row.mime_type,
    fileSizeBytes: Number(row.file_size_bytes) || 0,
    size: row.file_size_label || "0 KB",
    uploadedByFacultyId: row.uploaded_by_faculty_id,
    uploadedBy: row.uploaded_by_name,
    uploaded: row.created_at,
  };
}

export function getCourseStudyMaterialsByCourseCode(courseCode) {
  const db = getStudentPortalDb();
  const rows = db
    .prepare(
      "SELECT * FROM course_study_materials WHERE lower(course_code) = lower(?) ORDER BY created_at DESC"
    )
    .all(String(courseCode || "").trim());
  return rows.map(mapCourseMaterialRow);
}

export function getCourseStudyMaterialsByFacultyOrCourses(facultyId, courseCodes = []) {
  const db = getStudentPortalDb();
  const rows = db
    .prepare("SELECT * FROM course_study_materials ORDER BY created_at DESC")
    .all();
  const codeSet = new Set(courseCodes.map((c) => String(c).trim().toLowerCase()));
  const cleanFacId = String(facultyId || "").trim().toLowerCase();

  return rows
    .filter(
      (r) =>
        (cleanFacId && String(r.uploaded_by_faculty_id || "").trim().toLowerCase() === cleanFacId) ||
        codeSet.has(String(r.course_code || "").trim().toLowerCase())
    )
    .map(mapCourseMaterialRow);
}

export function getCourseStudyMaterialById(materialId) {
  const db = getStudentPortalDb();
  const row = db
    .prepare("SELECT * FROM course_study_materials WHERE material_id = ?")
    .get(String(materialId || "").trim());
  return mapCourseMaterialRow(row);
}

export function updateCourseStudyMaterial(materialId, updates = {}) {
  const db = getStudentPortalDb();
  const existing = db
    .prepare("SELECT * FROM course_study_materials WHERE material_id = ?")
    .get(String(materialId || "").trim());
  if (!existing) return null;

  db.prepare(`
    UPDATE course_study_materials
    SET title = COALESCE(?, title),
        category = COALESCE(?, category),
        course_code = COALESCE(?, course_code),
        course_name = COALESCE(?, course_name)
    WHERE material_id = ?
  `).run(
    updates.title ? String(updates.title).trim() : null,
    updates.type || updates.category ? String(updates.type || updates.category).trim() : null,
    updates.courseCode ? String(updates.courseCode).trim() : null,
    updates.courseName ? String(updates.courseName).trim() : null,
    String(materialId || "").trim()
  );

  return getCourseStudyMaterialById(materialId);
}

export function deleteCourseStudyMaterial(materialId) {
  const db = getStudentPortalDb();
  const existing = getCourseStudyMaterialById(materialId);
  if (!existing) return null;
  db.prepare("DELETE FROM course_study_materials WHERE material_id = ?").run(
    String(materialId || "").trim()
  );
  return existing;
}

const VALID_TIMETABLE_DAYS = new Set([
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
]);

function parseSingleClockMinutes(token) {
  const m = String(token || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const meridiem = m[3] ? m[3].toUpperCase() : "";
  if (mm < 0 || mm > 59) return null;
  if (meridiem) {
    if (hh < 1 || hh > 12) return null;
    if (meridiem === "PM" && hh !== 12) hh += 12;
    if (meridiem === "AM" && hh === 12) hh = 0;
  } else {
    if (hh < 0 || hh > 23) return null;
    // College afternoon schedule convention without AM/PM (1:00..6:59 -> 13:00..18:59)
    if (hh >= 1 && hh <= 6) hh += 12;
  }
  return hh * 60 + mm;
}

export function parseTimeSlotRange(timeSlot) {
  const parts = String(timeSlot || "").split(/\s*[-–]\s*/);
  if (parts.length !== 2) return null;
  const startMinutes = parseSingleClockMinutes(parts[0]);
  const endMinutes = parseSingleClockMinutes(parts[1]);
  if (
    startMinutes === null ||
    endMinutes === null ||
    startMinutes >= endMinutes ||
    startMinutes < 0 ||
    endMinutes > 1440
  ) {
    return null;
  }
  return { startMinutes, endMinutes };
}

function mapTimetableSlotRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    day: row.weekday,
    weekday: row.weekday,
    department: row.department,
    semester: Number(row.semester),
    time: row.time_slot,
    timeSlot: row.time_slot,
    startMinutes: Number(row.start_minutes),
    endMinutes: Number(row.end_minutes),
    subject: row.subject,
    code: row.course_code || "",
    courseCode: row.course_code || "",
    type: row.session_type || "Theory Lecture",
    batch: row.batch || "All",
    faculty: row.faculty,
    facultyId: row.faculty_id || "",
    room: row.room,
  };
}

export function getTimetableForFaculty({ facultyId = "", facultyName = "", weekday = "" }) {
  const db = getStudentPortalDb();
  const cleanId = String(facultyId || "").trim().toLowerCase();
  const cleanName = String(facultyName || "").trim().toLowerCase();
  const cleanDay = String(weekday || "").trim();

  const rows = db
    .prepare(`
      SELECT * FROM student_timetable
      WHERE (
        (? <> '' AND faculty_id <> '' AND lower(faculty_id) = ?)
        OR (? <> '' AND lower(faculty) = ?)
      )
      ${cleanDay ? "AND lower(weekday) = lower(?)" : ""}
      ORDER BY
        CASE weekday
          WHEN 'Monday' THEN 1
          WHEN 'Tuesday' THEN 2
          WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4
          WHEN 'Friday' THEN 5
          WHEN 'Saturday' THEN 6
          ELSE 7
        END,
        start_minutes ASC,
        id ASC
    `)
    .all(
      ...(cleanDay
        ? [cleanId, cleanId, cleanName, cleanName, cleanDay]
        : [cleanId, cleanId, cleanName, cleanName])
    );

  return rows.map(mapTimetableSlotRow);
}

export function listTimetableSlots({ department, semester, weekday, faculty } = {}) {
  const db = getStudentPortalDb();
  const rows = db
    .prepare(`
      SELECT * FROM student_timetable
      ORDER BY
        CASE weekday
          WHEN 'Monday' THEN 1
          WHEN 'Tuesday' THEN 2
          WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4
          WHEN 'Friday' THEN 5
          WHEN 'Saturday' THEN 6
          ELSE 7
        END,
        start_minutes ASC,
        id ASC
    `)
    .all();

  return rows
    .filter((r) => {
      if (department && String(r.department).toLowerCase() !== String(department).trim().toLowerCase()) {
        return false;
      }
      if (semester && Number(r.semester) !== Number(semester)) return false;
      if (weekday && String(r.weekday).toLowerCase() !== String(weekday).trim().toLowerCase()) {
        return false;
      }
      if (faculty && String(r.faculty).toLowerCase() !== String(faculty).trim().toLowerCase()) {
        return false;
      }
      return true;
    })
    .map(mapTimetableSlotRow);
}

function validateAndCheckSlotClashes(db, payload, excludeId = null) {
  const weekday = String(payload.weekday || payload.day || "").trim();
  const matchedDay = Array.from(VALID_TIMETABLE_DAYS).find(
    (d) => d.toLowerCase() === weekday.toLowerCase()
  );
  if (!matchedDay) {
    return { ok: false, status: 400, message: "Weekday must be Monday through Saturday." };
  }

  const department = String(payload.department || "").trim();
  const semester = Number(payload.semester);
  const subject = String(payload.subject || "").trim();
  const faculty = String(payload.faculty || "").trim();
  const facultyId = String(payload.facultyId || payload.faculty_id || "").trim();
  const room = String(payload.room || "").trim();
  const batch = String(payload.batch || "All").trim() || "All";
  const courseCode = String(payload.courseCode || payload.code || "").trim();
  const sessionType = String(payload.type || payload.sessionType || "Theory Lecture").trim();
  const timeSlot = String(payload.timeSlot || payload.time || "").trim();

  if (!department || !Number.isFinite(semester) || semester < 1 || semester > 8) {
    return { ok: false, status: 400, message: "Valid department and semester (1-8) are required." };
  }
  if (!subject || !faculty || !room) {
    return { ok: false, status: 400, message: "Subject, faculty, and room are required." };
  }

  let startMinutes = payload.startMinutes !== undefined ? Number(payload.startMinutes) : null;
  let endMinutes = payload.endMinutes !== undefined ? Number(payload.endMinutes) : null;
  if (startMinutes === null || endMinutes === null || !Number.isFinite(startMinutes) || !Number.isFinite(endMinutes)) {
    const parsed = parseTimeSlotRange(timeSlot);
    if (!parsed) {
      return {
        ok: false,
        status: 400,
        message: "Provide a valid timeSlot (e.g., '09:20 - 10:10') or valid startMinutes/endMinutes.",
      };
    }
    startMinutes = parsed.startMinutes;
    endMinutes = parsed.endMinutes;
  }

  if (startMinutes < 0 || endMinutes > 1440 || startMinutes >= endMinutes) {
    return { ok: false, status: 400, message: "Start time must be earlier than end time." };
  }

  const overlapping = db
    .prepare(`
      SELECT * FROM student_timetable
      WHERE lower(weekday) = lower(?)
        AND start_minutes < ?
        AND ? < end_minutes
        ${excludeId !== null ? "AND id <> ?" : ""}
    `)
    .all(...(excludeId !== null ? [matchedDay, endMinutes, startMinutes, excludeId] : [matchedDay, endMinutes, startMinutes]));

  for (const ex of overlapping) {
    // 1. Room clash check
    if (String(ex.room || "").trim().toLowerCase() === room.toLowerCase()) {
      return {
        ok: false,
        status: 409,
        clashType: "room",
        message: `Room clash: ${room} is already booked on ${matchedDay} (${ex.time_slot}) for ${ex.subject}.`,
      };
    }

    // 2. Faculty clash check
    const sameFacId =
      facultyId && ex.faculty_id && String(ex.faculty_id).trim().toLowerCase() === facultyId.toLowerCase();
    const sameFacName = String(ex.faculty || "").trim().toLowerCase() === faculty.toLowerCase();
    if (sameFacId || sameFacName) {
      return {
        ok: false,
        status: 409,
        clashType: "faculty",
        message: `Faculty clash: ${faculty} already teaches ${ex.subject} on ${matchedDay} (${ex.time_slot}).`,
      };
    }

    // 3. Batch / Division-Semester clash check
    const sameDeptSem =
      String(ex.department || "").trim().toLowerCase() === department.toLowerCase() &&
      Number(ex.semester) === semester;
    const exBatch = String(ex.batch || "All").trim().toLowerCase();
    const newBatchLower = batch.toLowerCase();
    if (sameDeptSem && (exBatch === "all" || newBatchLower === "all" || exBatch === newBatchLower)) {
      return {
        ok: false,
        status: 409,
        clashType: "batch",
        message: `Batch clash: ${department} Semester ${semester} (${batch}) already has ${ex.subject} scheduled on ${matchedDay} (${ex.time_slot}).`,
      };
    }
  }

  return {
    ok: true,
    normalized: {
      department,
      semester,
      weekday: matchedDay,
      timeSlot: timeSlot || `${String(Math.floor(startMinutes / 60)).padStart(2, "0")}:${String(startMinutes % 60).padStart(2, "0")} - ${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`,
      startMinutes,
      endMinutes,
      subject,
      faculty,
      facultyId,
      room,
      courseCode,
      sessionType,
      batch,
    },
  };
}

export function createTimetableSlotWithClashCheck(payload) {
  const db = getStudentPortalDb();
  const check = validateAndCheckSlotClashes(db, payload, null);
  if (!check.ok) return check;

  const s = check.normalized;
  const result = db
    .prepare(`
      INSERT INTO student_timetable (
        department, semester, weekday, time_slot, start_minutes, end_minutes,
        subject, faculty, room, course_code, session_type, batch, faculty_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      s.department,
      s.semester,
      s.weekday,
      s.timeSlot,
      s.startMinutes,
      s.endMinutes,
      s.subject,
      s.faculty,
      s.room,
      s.courseCode,
      s.sessionType,
      s.batch,
      s.facultyId
    );

  const created = db
    .prepare("SELECT * FROM student_timetable WHERE id = ?")
    .get(result.lastInsertRowid);
  return { ok: true, status: 201, slot: mapTimetableSlotRow(created) };
}

export function updateTimetableSlotWithClashCheck(id, payload) {
  const db = getStudentPortalDb();
  const numId = Number(id);
  const existing = db.prepare("SELECT * FROM student_timetable WHERE id = ?").get(numId);
  if (!existing) {
    return { ok: false, status: 404, message: "Timetable slot not found." };
  }

  const mergedPayload = {
    department: payload.department ?? existing.department,
    semester: payload.semester ?? existing.semester,
    weekday: payload.weekday ?? payload.day ?? existing.weekday,
    timeSlot: payload.timeSlot ?? payload.time ?? existing.time_slot,
    startMinutes: payload.startMinutes,
    endMinutes: payload.endMinutes,
    subject: payload.subject ?? existing.subject,
    faculty: payload.faculty ?? existing.faculty,
    facultyId: payload.facultyId ?? payload.faculty_id ?? existing.faculty_id,
    room: payload.room ?? existing.room,
    courseCode: payload.courseCode ?? payload.code ?? existing.course_code,
    type: payload.type ?? payload.sessionType ?? existing.session_type,
    batch: payload.batch ?? existing.batch,
  };

  const check = validateAndCheckSlotClashes(db, mergedPayload, numId);
  if (!check.ok) return check;

  const s = check.normalized;
  db.prepare(`
    UPDATE student_timetable
    SET department = ?, semester = ?, weekday = ?, time_slot = ?, start_minutes = ?, end_minutes = ?,
        subject = ?, faculty = ?, room = ?, course_code = ?, session_type = ?, batch = ?, faculty_id = ?
    WHERE id = ?
  `).run(
    s.department,
    s.semester,
    s.weekday,
    s.timeSlot,
    s.startMinutes,
    s.endMinutes,
    s.subject,
    s.faculty,
    s.room,
    s.courseCode,
    s.sessionType,
    s.batch,
    s.facultyId,
    numId
  );

  const updated = db.prepare("SELECT * FROM student_timetable WHERE id = ?").get(numId);
  return { ok: true, status: 200, slot: mapTimetableSlotRow(updated) };
}

export function deleteTimetableSlotById(id) {
  const db = getStudentPortalDb();
  const numId = Number(id);
  const existing = db.prepare("SELECT * FROM student_timetable WHERE id = ?").get(numId);
  if (!existing) return null;
  db.prepare("DELETE FROM student_timetable WHERE id = ?").run(numId);
  return mapTimetableSlotRow(existing);
}

export const ALLOWED_FACULTY_SLOTS = [
  "Morning Slots (09:00 AM – 01:00 PM)",
  "Afternoon Slots (01:30 PM – 04:10 PM)",
  "Flexible / Balanced Distribution",
];

export function getFacultySettingsPreferences({ userId, facultyId }) {
  const db = getStudentPortalDb();
  const cleanUid = String(userId || "").trim();
  const cleanFid = String(facultyId || cleanUid).trim();

  let row = db
    .prepare("SELECT * FROM faculty_settings WHERE user_id = ?")
    .get(cleanUid);

  if (!row) {
    db.prepare(`
      INSERT OR IGNORE INTO faculty_settings (
        user_id, faculty_id, submission_alerts, exam_duty_alerts, department_circulars, preferred_slot, consultation_hours
      ) VALUES (?, ?, 1, 1, 1, ?, ?)
    `).run(
      cleanUid,
      cleanFid,
      ALLOWED_FACULTY_SLOTS[0],
      "Friday Afternoon (02:00 PM – 04:10 PM)"
    );
    row = db
      .prepare("SELECT * FROM faculty_settings WHERE user_id = ?")
      .get(cleanUid);
  }

  return {
    submissionAlerts: Boolean(row?.submission_alerts ?? 1),
    examDutyAlerts: Boolean(row?.exam_duty_alerts ?? 1),
    departmentCirculars: Boolean(row?.department_circulars ?? 1),
    preferredSlot: ALLOWED_FACULTY_SLOTS.includes(row?.preferred_slot)
      ? row.preferred_slot
      : ALLOWED_FACULTY_SLOTS[0],
    consultationHours:
      String(row?.consultation_hours || "").trim() ||
      "Friday Afternoon (02:00 PM – 04:10 PM)",
  };
}

export function updateFacultySettingsPreferences({
  userId,
  facultyId,
  submissionAlerts,
  examDutyAlerts,
  departmentCirculars,
  preferredSlot,
  consultationHours,
}) {
  const db = getStudentPortalDb();
  const cleanUid = String(userId || "").trim();
  const cleanFid = String(facultyId || cleanUid).trim();
  const current = getFacultySettingsPreferences({ userId: cleanUid, facultyId: cleanFid });

  const resolvedSlot = ALLOWED_FACULTY_SLOTS.includes(preferredSlot)
    ? preferredSlot
    : current.preferredSlot;
  const resolvedConsult =
    typeof consultationHours === "string" && consultationHours.trim()
      ? consultationHours.trim().slice(0, 120)
      : current.consultationHours;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO faculty_settings (
      user_id, faculty_id, submission_alerts, exam_duty_alerts, department_circulars,
      preferred_slot, consultation_hours, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      faculty_id = excluded.faculty_id,
      submission_alerts = excluded.submission_alerts,
      exam_duty_alerts = excluded.exam_duty_alerts,
      department_circulars = excluded.department_circulars,
      preferred_slot = excluded.preferred_slot,
      consultation_hours = excluded.consultation_hours,
      updated_at = excluded.updated_at
  `).run(
    cleanUid,
    cleanFid,
    submissionAlerts ? 1 : 0,
    examDutyAlerts ? 1 : 0,
    departmentCirculars ? 1 : 0,
    resolvedSlot,
    resolvedConsult,
    now
  );

  return getFacultySettingsPreferences({ userId: cleanUid, facultyId: cleanFid });
}

export function checkAndRecordContactRateLimit({
  ip = "unknown",
  email = "",
  maxRequests = 5,
  windowMs = 15 * 60 * 1000,
  cooldownMs = 15000,
} = {}) {
  const db = getStudentPortalDb();
  const cleanIp = String(ip || "unknown").trim().toLowerCase() || "unknown";
  const cleanEmail = String(email || "").trim().toLowerCase();
  const rateKeys = cleanEmail
    ? [`ip:${cleanIp}`, `email:${cleanEmail}`]
    : [`ip:${cleanIp}`];
  const now = Date.now();

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const key of rateKeys) {
      const existing = db
        .prepare(
          "SELECT window_start_at, request_count, last_request_at FROM contact_rate_limits WHERE rate_key = ?"
        )
        .get(key);

      if (existing) {
        const sinceLast = now - Number(existing.last_request_at || 0);
        if (cooldownMs > 0 && sinceLast < cooldownMs) {
          db.exec("COMMIT");
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((cooldownMs - sinceLast) / 1000)
          );
          return {
            allowed: false,
            retryAfterSeconds,
            message: `Please wait ${retryAfterSeconds} second(s) before sending another inquiry.`,
          };
        }

        const inWindow = now - Number(existing.window_start_at || 0) < windowMs;
        if (inWindow && Number(existing.request_count || 0) >= maxRequests) {
          db.exec("COMMIT");
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((Number(existing.window_start_at) + windowMs - now) / 1000)
          );
          return {
            allowed: false,
            retryAfterSeconds,
            message:
              "Too many inquiries submitted in a short period. Please try again later.",
          };
        }
      }
    }

    for (const key of rateKeys) {
      const existing = db
        .prepare(
          "SELECT window_start_at, request_count FROM contact_rate_limits WHERE rate_key = ?"
        )
        .get(key);

      let windowStartAt = now;
      let requestCount = 1;
      if (existing && now - Number(existing.window_start_at || 0) < windowMs) {
        windowStartAt = Number(existing.window_start_at);
        requestCount = Number(existing.request_count || 0) + 1;
      }

      db.prepare(`
        INSERT INTO contact_rate_limits (rate_key, window_start_at, request_count, last_request_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(rate_key) DO UPDATE SET
          window_start_at = excluded.window_start_at,
          request_count = excluded.request_count,
          last_request_at = excluded.last_request_at
      `).run(key, windowStartAt, requestCount, now);
    }

    db.exec("COMMIT");
    return { allowed: true, retryAfterSeconds: 0 };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getAdminSystemSettings() {
  const db = getStudentPortalDb();
  const row = db
    .prepare(
      "SELECT academic_session, fee_reminder_emails_enabled, inquiry_emails_enabled, updated_by, updated_at FROM admin_system_settings WHERE id = 1"
    )
    .get();

  return {
    academicSession:
      row?.academic_session || "Academic Term 2026 - 2027 (Odd & Even Semesters)",
    feeReminderEmailsEnabled: Boolean(row?.fee_reminder_emails_enabled ?? 1),
    inquiryEmailsEnabled: Boolean(row?.inquiry_emails_enabled ?? 1),
    updatedBy: row?.updated_by || "",
    updatedAt: row?.updated_at || null,
  };
}

export function updateAdminSystemSettings({
  academicSession,
  feeReminderEmailsEnabled,
  inquiryEmailsEnabled,
  updatedBy = "Administrator",
}) {
  const db = getStudentPortalDb();
  const current = getAdminSystemSettings();
  const nextSession =
    academicSession !== undefined
      ? String(academicSession).trim()
      : current.academicSession;
  if (!nextSession) {
    return {
      ok: false,
      status: 400,
      message: "Academic session cannot be empty.",
    };
  }

  const nextFeeEmails =
    feeReminderEmailsEnabled !== undefined
      ? Boolean(feeReminderEmailsEnabled)
      : current.feeReminderEmailsEnabled;
  const nextInquiryEmails =
    inquiryEmailsEnabled !== undefined
      ? Boolean(inquiryEmailsEnabled)
      : current.inquiryEmailsEnabled;
  const updatedAt = new Date().toISOString();

  db.prepare(`
    UPDATE admin_system_settings
    SET academic_session = ?,
        fee_reminder_emails_enabled = ?,
        inquiry_emails_enabled = ?,
        updated_by = ?,
        updated_at = ?
    WHERE id = 1
  `).run(
    nextSession,
    nextFeeEmails ? 1 : 0,
    nextInquiryEmails ? 1 : 0,
    String(updatedBy || "Administrator"),
    updatedAt
  );

  return {
    ok: true,
    settings: getAdminSystemSettings(),
  };
}

// Non-secret operational SQLite tables included in full backup/restore
const PORTAL_BACKUP_TABLES = [
  "admin_system_settings",
  "student_timetable",
  "campus_events",
  "course_catalog_meta",
  "student_course_marks",
  "student_subject_attendance",
  "student_semester_results",
  "student_settings",
  "faculty_profile_extras",
  "faculty_settings",
  "course_study_materials",
  "library_books",
  "library_issued_books",
  "library_reservations",
  "student_notice_bookmarks",
  "admin_change_audit_logs",
];

export function exportPortalSqliteTables() {
  const db = getStudentPortalDb();
  const dump = {};
  for (const tbl of PORTAL_BACKUP_TABLES) {
    dump[tbl] = db.prepare(`SELECT * FROM ${tbl}`).all();
  }
  return dump;
}

export function restorePortalSqliteTables(tablesDump = {}) {
  const db = getStudentPortalDb();
  const restoredCounts = {};

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const tbl of PORTAL_BACKUP_TABLES) {
      const rows = Array.isArray(tablesDump?.[tbl]) ? tablesDump[tbl] : null;
      if (!rows) continue;

      const validCols = db
        .prepare(`PRAGMA table_info(${tbl})`)
        .all()
        .map((c) => c.name);
      const validColSet = new Set(validCols);

      let count = 0;
      for (const row of rows) {
        if (!row || typeof row !== "object") continue;
        const cols = Object.keys(row).filter((k) => validColSet.has(k));
        if (cols.length === 0) continue;

        const placeholders = cols.map(() => "?").join(", ");
        const sql = `INSERT OR REPLACE INTO ${tbl} (${cols.join(", ")}) VALUES (${placeholders})`;
        const values = cols.map((c) => (row[c] === undefined ? null : row[c]));
        db.prepare(sql).run(...values);
        count += 1;
      }
      restoredCounts[tbl] = count;
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return restoredCounts;
}

export function resetContactRateLimitForKey({ ip = "", email = "" } = {}) {
  const db = getStudentPortalDb();
  if (ip) {
    db.prepare("DELETE FROM contact_rate_limits WHERE rate_key = ?").run(
      `ip:${String(ip).trim().toLowerCase()}`
    );
  }
  if (email) {
    db.prepare("DELETE FROM contact_rate_limits WHERE rate_key = ?").run(
      `email:${String(email).trim().toLowerCase()}`
    );
  }
}

const FEE_REMINDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function checkFeeReminderCooldown(enrollment, windowMs = FEE_REMINDER_COOLDOWN_MS) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment || "").trim();
  const row = db
    .prepare(
      "SELECT enrollment, last_sent_at, recipient_email, due_amount, sent_by FROM fee_reminder_logs WHERE enrollment = ?"
    )
    .get(cleanEnr);

  if (!row) {
    return { allowed: true, lastSentAt: null, retryAfterSeconds: 0 };
  }

  const elapsed = Date.now() - Number(row.last_sent_at || 0);
  if (elapsed < windowMs) {
    const remainingMs = windowMs - elapsed;
    const retryAfterHours = Math.ceil(remainingMs / (60 * 60 * 1000));
    return {
      allowed: false,
      lastSentAt: new Date(Number(row.last_sent_at)).toISOString(),
      retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
      retryAfterHours,
      recipientEmail: row.recipient_email,
    };
  }

  return {
    allowed: true,
    lastSentAt: new Date(Number(row.last_sent_at)).toISOString(),
    retryAfterSeconds: 0,
  };
}

export function recordFeeReminderSent({
  enrollment,
  recipientEmail,
  dueAmount = 0,
  sentBy = "",
}) {
  const db = getStudentPortalDb();
  const cleanEnr = String(enrollment || "").trim();
  const now = Date.now();
  db.prepare(`
    INSERT INTO fee_reminder_logs (enrollment, last_sent_at, recipient_email, due_amount, sent_by)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(enrollment) DO UPDATE SET
      last_sent_at = excluded.last_sent_at,
      recipient_email = excluded.recipient_email,
      due_amount = excluded.due_amount,
      sent_by = excluded.sent_by
  `).run(cleanEnr, now, String(recipientEmail || ""), Number(dueAmount) || 0, String(sentBy || ""));

  return new Date(now).toISOString();
}

export function getFeeReminderLogMap() {
  const db = getStudentPortalDb();
  const rows = db
    .prepare("SELECT enrollment, last_sent_at, recipient_email, sent_by FROM fee_reminder_logs")
    .all();
  const map = {};
  const now = Date.now();
  for (const r of rows) {
    const sentAt = Number(r.last_sent_at || 0);
    const cooldownActive = now - sentAt < FEE_REMINDER_COOLDOWN_MS;
    map[String(r.enrollment)] = {
      lastReminderAt: new Date(sentAt).toISOString(),
      cooldownActive,
      sentBy: r.sent_by || "",
      nextAllowedAt: cooldownActive
        ? new Date(sentAt + FEE_REMINDER_COOLDOWN_MS).toISOString()
        : null,
    };
  }
  return map;
}

export function clearFeeReminderLog(enrollment) {
  const db = getStudentPortalDb();
  db.prepare("DELETE FROM fee_reminder_logs WHERE enrollment = ?").run(String(enrollment || "").trim());
}

export function recordAdminAuditLog({
  domain,
  entityId,
  action,
  changedById = "ADMIN",
  changedByName = "Administrator",
  summary = "",
  beforeData = null,
  afterData = null,
}) {
  const db = getStudentPortalDb();
  const createdAt = new Date().toISOString();
  const info = db
    .prepare(`
      INSERT INTO admin_change_audit_logs (
        domain, entity_id, action, changed_by_id, changed_by_name, summary, before_json, after_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      String(domain || "").trim(),
      String(entityId || "").trim(),
      String(action || "").trim(),
      String(changedById || "ADMIN").trim(),
      String(changedByName || "Administrator").trim(),
      String(summary || "").trim(),
      beforeData != null ? JSON.stringify(beforeData) : null,
      afterData != null ? JSON.stringify(afterData) : null,
      createdAt
    );

  return {
    id: info.lastInsertRowid,
    domain,
    entityId,
    action,
    changedById,
    changedByName,
    summary,
    beforeData,
    afterData,
    createdAt,
  };
}

export function listAdminAuditLogs({ domain, entityId = "", limit = 100 } = {}) {
  const db = getStudentPortalDb();
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 250);
  const rows = entityId
    ? db
        .prepare(
          "SELECT * FROM admin_change_audit_logs WHERE domain = ? AND entity_id = ? ORDER BY id DESC LIMIT ?"
        )
        .all(String(domain || ""), String(entityId), safeLimit)
    : db
        .prepare(
          "SELECT * FROM admin_change_audit_logs WHERE domain = ? ORDER BY id DESC LIMIT ?"
        )
        .all(String(domain || ""), safeLimit);

  return rows.map((r) => ({
    id: r.id,
    domain: r.domain,
    entityId: r.entity_id,
    action: r.action,
    changedById: r.changed_by_id,
    changedByName: r.changed_by_name,
    summary: r.summary,
    beforeData: r.before_json ? JSON.parse(r.before_json) : null,
    afterData: r.after_json ? JSON.parse(r.after_json) : null,
    createdAt: r.created_at,
  }));
}
