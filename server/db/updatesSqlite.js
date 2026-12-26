import fs from "fs";
import path from "path";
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
const DB_PATH = path.join(SQLITE_DIR, "public_updates.sqlite");

let dbInstance = null;

const SEED_UPDATES = [
  {
    slug: "news-1",
    type: "news",
    item_id: 1,
    title: "AI Workshop on Generative AI",
    date_label: "18 Jul 2026",
    published_at: "2026-07-18",
    category: "Workshop",
    is_important: 0,
    event_time: "10:00 AM",
    venue: "Seminar Hall",
    topics_json: JSON.stringify([
      "Introduction to Artificial Intelligence",
      "Prompt Engineering",
      "ChatGPT & Gemini",
      "AI Tools for Students",
      "Hands-on Practical Session",
    ]),
    notice_number: null,
    department: null,
    content: `C. K. Pithawala College of Engineering & Technology is organizing an AI Workshop on Generative AI for all students.

All students are encouraged to participate.`,
  },
  {
    slug: "news-2",
    type: "news",
    item_id: 2,
    title: "Smart India Hackathon Registration Open",
    date_label: "15 Jul 2026",
    published_at: "2026-07-15",
    category: "Hackathon",
    is_important: 0,
    event_time: null,
    venue: null,
    topics_json: null,
    notice_number: null,
    department: null,
    content: `Registration for Smart India Hackathon 2026 has started.

Students from all departments can participate.

Last Date:
25 July 2026

Interested students should register through the Innovation Cell.`,
  },
  {
    slug: "news-3",
    type: "news",
    item_id: 3,
    title: "Admission Open for First Year 2026",
    date_label: "10 Jul 2026",
    published_at: "2026-07-10",
    category: "Admission",
    is_important: 0,
    event_time: null,
    venue: null,
    topics_json: null,
    notice_number: null,
    department: null,
    content: `Admissions for the Academic Year 2026-27 have started.

Programs Offered:

• Information Technology
• Computer Engineering
• Civil Engineering
• Mechanical Engineering
• Electrical Engineering
• Electronics & Communication
• Artificial Intelligence & Machine Learning

Visit the Admission Cell for more details.`,
  },
  {
    slug: "notice-1",
    type: "notice",
    item_id: 1,
    title: "Semester 5 Fee Circular",
    date_label: "17 Jul 2026",
    published_at: "2026-07-17",
    category: "Fees",
    is_important: 1,
    event_time: null,
    venue: null,
    topics_json: null,
    notice_number: "CKPCET/ACAD/2026/101",
    department: "Accounts Department",
    content: `All Semester 5 students are informed to pay their tuition fees on or before 31 July 2026.

Students can pay fees through the college ERP portal or at the Accounts Office during working hours.

Late fee will be applicable after the due date.

For any queries, contact the Accounts Department.`,
  },
  {
    slug: "notice-2",
    type: "notice",
    item_id: 2,
    title: "GTU Mid-Sem Exam Timetable",
    date_label: "14 Jul 2026",
    published_at: "2026-07-14",
    category: "Exam",
    is_important: 1,
    event_time: null,
    venue: null,
    topics_json: null,
    notice_number: "CKPCET/EXAM/2026/102",
    department: "Examination Cell",
    content: `GTU has released the Mid-Sem Examination timetable for all Semester 5 students.

Students are advised to download the timetable and prepare accordingly.

Reporting time is 20 minutes before the examination.`,
  },
  {
    slug: "notice-3",
    type: "notice",
    item_id: 3,
    title: "Library Membership Renewal",
    date_label: "12 Jul 2026",
    published_at: "2026-07-12",
    category: "Library",
    is_important: 0,
    event_time: null,
    venue: null,
    topics_json: null,
    notice_number: "CKPCET/LIB/2026/103",
    department: "Central Library",
    content: `Students whose library membership has expired should renew it before 25 July 2026.

Carry your ID card while visiting the library.`,
  },
];

function ensureColumns(db) {
  const existingCols = new Set(
    db
      .prepare("PRAGMA table_info(public_updates)")
      .all()
      .map((col) => col.name)
  );

  const requiredCols = [
    ["published_at", "TEXT NOT NULL DEFAULT ''"],
    ["category", "TEXT NOT NULL DEFAULT 'General'"],
    ["is_important", "INTEGER NOT NULL DEFAULT 0"],
    ["event_time", "TEXT"],
    ["venue", "TEXT"],
    ["topics_json", "TEXT"],
    ["notice_number", "TEXT"],
    ["department", "TEXT"],
  ];

  for (const [name, definition] of requiredCols) {
    if (!existingCols.has(name)) {
      db.exec(`ALTER TABLE public_updates ADD COLUMN ${name} ${definition};`);
    }
  }
}

export function initUpdatesSqlite() {
  if (dbInstance) return dbInstance;

  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    CREATE TABLE IF NOT EXISTS public_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('news', 'notice')),
      item_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      date_label TEXT NOT NULL,
      published_at TEXT NOT NULL,
      category TEXT NOT NULL,
      is_important INTEGER NOT NULL DEFAULT 0,
      content TEXT NOT NULL,
      event_time TEXT,
      venue TEXT,
      topics_json TEXT,
      notice_number TEXT,
      department TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe schema evolution for existing databases without deleting rows
  ensureColumns(db);

  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM public_updates").get();
  if (!countRow || countRow.cnt === 0) {
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO public_updates (
        slug, type, item_id, title, date_label, published_at, category,
        is_important, content, event_time, venue, topics_json, notice_number, department
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of SEED_UPDATES) {
      insertStmt.run(
        item.slug,
        item.type,
        item.item_id,
        item.title,
        item.date_label,
        item.published_at,
        item.category,
        item.is_important,
        item.content,
        item.event_time,
        item.venue,
        item.topics_json,
        item.notice_number,
        item.department
      );
    }
  }

  dbInstance = db;
  console.log("🗄️  [SQLite] Public Updates store initialized (server/db/public_updates.sqlite)");
  return dbInstance;
}

function mapRow(row) {
  if (!row) return null;
  let topics = [];
  if (row.topics_json) {
    try {
      const parsed = JSON.parse(row.topics_json);
      if (Array.isArray(parsed)) topics = parsed;
    } catch {
      topics = [];
    }
  }

  return {
    id: row.item_id,
    slug: row.slug,
    type: row.type,
    title: row.title,
    date: row.date_label,
    publishedAt: row.published_at,
    category: row.category,
    isImportant: Boolean(row.is_important),
    eventTime: row.event_time || null,
    venue: row.venue || null,
    topics,
    number: row.notice_number || null,
    department: row.department || null,
    content: row.content,
  };
}

export function getPublicUpdates() {
  const db = initUpdatesSqlite();
  const rows = db
    .prepare(
      `SELECT * FROM public_updates ORDER BY published_at DESC, item_id ASC`
    )
    .all();

  const mapped = rows.map(mapRow);
  return {
    news: mapped.filter((r) => r.type === "news"),
    notices: mapped.filter((r) => r.type === "notice"),
  };
}

export function getPublicListByType(type, category = "") {
  const db = initUpdatesSqlite();
  let rows;
  if (category && category.toLowerCase() !== "all") {
    rows = db
      .prepare(
        `SELECT * FROM public_updates WHERE type = ? AND LOWER(category) = LOWER(?) ORDER BY published_at DESC, item_id ASC`
      )
      .all(type, category);
  } else {
    rows = db
      .prepare(
        `SELECT * FROM public_updates WHERE type = ? ORDER BY published_at DESC, item_id ASC`
      )
      .all(type);
  }
  return rows.map(mapRow);
}

export function getPublicItemById(type, id) {
  const db = initUpdatesSqlite();
  const numericId = Number(id);
  const row = Number.isFinite(numericId)
    ? db
        .prepare(`SELECT * FROM public_updates WHERE type = ? AND item_id = ?`)
        .get(type, numericId)
    : db
        .prepare(`SELECT * FROM public_updates WHERE type = ? AND slug = ?`)
        .get(type, String(id));

  if (!row) return null;

  const relatedRows = db
    .prepare(
      `SELECT * FROM public_updates WHERE type = ? AND item_id != ? ORDER BY published_at DESC, item_id ASC LIMIT 3`
    )
    .all(type, row.item_id);

  return {
    item: mapRow(row),
    related: relatedRows.map(mapRow),
  };
}

export function exportPublicUpdatesRows() {
  const db = initUpdatesSqlite();
  return db.prepare("SELECT * FROM public_updates ORDER BY id ASC").all();
}

export function restorePublicUpdatesRows(rows = []) {
  if (!Array.isArray(rows)) return 0;
  const db = initUpdatesSqlite();
  const stmt = db.prepare(`
    INSERT INTO public_updates (
      slug, type, item_id, title, date_label, published_at, category,
      is_important, event_time, venue, topics_json, notice_number, department, content
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      type = excluded.type,
      item_id = excluded.item_id,
      title = excluded.title,
      date_label = excluded.date_label,
      published_at = excluded.published_at,
      category = excluded.category,
      is_important = excluded.is_important,
      event_time = excluded.event_time,
      venue = excluded.venue,
      topics_json = excluded.topics_json,
      notice_number = excluded.notice_number,
      department = excluded.department,
      content = excluded.content
  `);

  let count = 0;
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const r of rows) {
      if (!r || !r.slug || !r.type || !r.title) continue;
      stmt.run(
        String(r.slug),
        String(r.type),
        Number(r.item_id) || 1,
        String(r.title),
        String(r.date_label || ""),
        String(r.published_at || ""),
        String(r.category || "General"),
        Number(r.is_important) ? 1 : 0,
        r.event_time || null,
        r.venue || null,
        r.topics_json || null,
        r.notice_number || null,
        r.department || null,
        String(r.content || "")
      );
      count += 1;
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return count;
}
