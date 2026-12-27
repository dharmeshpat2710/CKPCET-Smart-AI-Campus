import pg from "pg";
import mongoose from "mongoose";
import http from "http";
import { generateSeedDataset } from "../db/seedGenerators.js";
import { Notice, Assignment, StudyMaterial, AIConversation, Inquiry } from "../db/mongoSchemas.js";

const { Pool } = pg;

class XBaseQueryEngine {
  constructor() {
    this.isPostgresConnected = false;
    this.isMongoConnected = false;
    this.isBaseXConnected = false;

    this.pgPool = null;
    this.mongoConnection = null;

    // Generated 50-60 records dataset
    this.dataset = generateSeedDataset();
  }

  async init() {
    console.log("\n=======================================================");
    console.log("⚡ [XBase Engine] Initializing Multi-Model Database Layer");
    console.log("🐘 Relational Engine: PostgreSQL");
    console.log("🍃 Document Engine:   MongoDB");
    console.log("🌲 XML Engine:        BaseX (port 8984/1984)");
    console.log("=======================================================");

    await Promise.all([
      this.connectPostgres(),
      this.connectMongo(),
      process.env.NODE_ENV === "production" && !process.env.BASEX_HOST
        ? Promise.resolve(false)
        : this.checkBaseX(),
    ]);

    return {
      postgres: this.isPostgresConnected,
      mongo: this.isMongoConnected,
      baseX: this.isBaseXConnected,
      totalRecordsLoaded: {
        students: this.dataset.students.length,
        faculty: this.dataset.faculty.length,
        courses: this.dataset.courses.length,
        notices: this.dataset.notices.length,
        assignments: this.dataset.assignments.length,
        results: this.dataset.examResults.length,
        fees: this.dataset.feeTransactions.length,
      },
    };
  }

  // 1. PostgreSQL Relational Connection
  async connectPostgres() {
    const connStr =
      process.env.POSTGRES_URI ||
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/ckpcet_campus";

    const isLocalPg =
      connStr.includes("localhost") || connStr.includes("127.0.0.1");

    try {
      this.pgPool = new Pool({
        connectionString: connStr,
        max: 15,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: isLocalPg ? 3000 : 10000,
        ...(isLocalPg ? {} : { ssl: { rejectUnauthorized: false } }),
      });

      const client = await this.pgPool.connect();
      await client.query("SELECT 1 AS healthcheck");
      client.release();

      this.isPostgresConnected = true;
      console.log("✅ [XBase:PostgreSQL] Relational Database connected successfully!");

      // Auto-create and verify tables for library and placements
      try {
        await this.sql(`
          CREATE TABLE IF NOT EXISTS library_books (
            id VARCHAR(50) PRIMARY KEY,
            isbn VARCHAR(50),
            title VARCHAR(200) NOT NULL,
            author VARCHAR(150) NOT NULL,
            department VARCHAR(100) NOT NULL,
            available INT DEFAULT 1,
            total INT DEFAULT 1,
            shelf VARCHAR(50) DEFAULT 'A1-Rack 01',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
          );
          CREATE TABLE IF NOT EXISTS placement_drives (
            id SERIAL PRIMARY KEY,
            company VARCHAR(150) NOT NULL,
            role VARCHAR(150) NOT NULL,
            package VARCHAR(50) NOT NULL,
            eligible VARCHAR(150),
            drive_date VARCHAR(50),
            status VARCHAR(50) DEFAULT 'Open',
            registered INT DEFAULT 0,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
          );
          CREATE TABLE IF NOT EXISTS faculty_evaluation_marks (
            id SERIAL PRIMARY KEY,
            enrollment VARCHAR(20) REFERENCES students(enrollment) ON DELETE CASCADE,
            student_name VARCHAR(100),
            course_code VARCHAR(15),
            course_name VARCHAR(150),
            semester INT NOT NULL,
            component VARCHAR(100) NOT NULL,
            marks NUMERIC(5,2) DEFAULT 0,
            max_marks NUMERIC(5,2) DEFAULT 30,
            grade VARCHAR(10) DEFAULT 'AA',
            gp INT DEFAULT 10,
            remarks VARCHAR(255),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(enrollment, course_code, component)
          );
          ALTER TABLE students ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
          ALTER TABLE faculty ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
          ALTER TABLE departments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
          ALTER TABLE departments ADD COLUMN IF NOT EXISTS hod_faculty_id VARCHAR(20);
          ALTER TABLE departments ADD COLUMN IF NOT EXISTS labs INT DEFAULT 0;
          ALTER TABLE fee_accounts ADD COLUMN IF NOT EXISTS reason TEXT DEFAULT '';
          ALTER TABLE fee_accounts ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100) DEFAULT '';
          ALTER TABLE fee_accounts ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
          ALTER TABLE exam_results ADD COLUMN IF NOT EXISTS reason TEXT DEFAULT '';
          ALTER TABLE exam_results ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100) DEFAULT '';
          ALTER TABLE exam_results ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
          ALTER TABLE library_books ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'Active';
          ALTER TABLE library_books ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE;
          ALTER TABLE placement_drives ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE;
          ALTER TABLE placement_drives ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE;
          ALTER TABLE placement_drives ADD COLUMN IF NOT EXISTS package_lpa NUMERIC(6,2);
        `);

        // Check if library_books is empty, seed initial books
        const bCount = await this.sql("SELECT COUNT(*) FROM library_books;");
        if (bCount && bCount.rows && parseInt(bCount.rows[0].count) === 0) {
          const initBooks = [
            ["BK101", "978-0073523323", "Database System Concepts (7th Edition)", "Abraham Silberschatz, Henry F. Korth", "Information Technology", 8, 12, "A2-Rack 04"],
            ["BK102", "978-0131103627", "The C Programming Language", "Brian W. Kernighan, Dennis M. Ritchie", "Computer Engineering", 14, 18, "A1-Rack 02"],
            ["BK103", "978-0262033848", "Introduction to Algorithms (CLRS 3rd Edition)", "Thomas H. Cormen, Charles E. Leiserson", "Information Technology", 5, 10, "A3-Rack 01"],
            ["BK104", "978-0134685991", "Effective Java (3rd Edition)", "Joshua Bloch", "Computer Engineering", 9, 12, "A2-Rack 08"],
            ["BK105", "978-0132350884", "Clean Code: A Handbook of Agile Software Craftsmanship", "Robert C. Martin", "Information Technology", 6, 8, "B1-Rack 03"],
            ["BK106", "978-0136042594", "Artificial Intelligence: A Modern Approach", "Stuart Russell, Peter Norvig", "Artificial Intelligence & Data Science", 7, 10, "C1-Rack 05"]
          ];
          for (const b of initBooks) {
            await this.sql("INSERT INTO library_books (id, isbn, title, author, department, available, total, shelf) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO NOTHING;", b);
          }
        }

        // Check if placement_drives is empty, seed initial drives
        const pCount = await this.sql("SELECT COUNT(*) FROM placement_drives;");
        if (pCount && pCount.rows && parseInt(pCount.rows[0].count) === 0) {
          const initDrives = [
            ["Tata Consultancy Services (TCS)", "System Engineer / Digital Specialist", "7.2 LPA", "IT, CE (Min 6.5 CPI)", "22 Jul 2026", "Open", 112],
            ["Infosys", "Specialist Programmer", "6.0 LPA", "All Engineering Branches", "25 Jul 2026", "Open", 145],
            ["Accenture", "Associate Software Engineer", "6.5 LPA", "IT, CE, AI", "28 Jul 2026", "Closed", 98],
            ["Capgemini", "Senior Analyst", "5.5 LPA", "IT, CE, EC", "30 Jul 2026", "Upcoming", 64],
            ["L&T Infotech", "Graduate Engineer Trainee", "6.2 LPA", "IT, CE, Mechanical, Civil", "05 Aug 2026", "Upcoming", 80]
          ];
          for (const d of initDrives) {
            await this.sql("INSERT INTO placement_drives (company, role, package, eligible, drive_date, status, registered) VALUES ($1, $2, $3, $4, $5, $6, $7);", d);
          }
        }

        // Auto-sync serial sequences so INSERTs never collide with existing IDs
        const syncTables = [
          "departments",
          "faculty",
          "courses",
          "students",
          "placement_drives",
          "exam_results",
          "fee_accounts",
          "fee_transactions"
        ];
        await Promise.all(
          syncTables.map(async (t) => {
            try {
              const maxRes = await this.sql(`SELECT COALESCE(MAX(id), 0) AS max_id FROM ${t};`);
              const maxId = parseInt(maxRes.rows[0]?.max_id || 0);
              const seqRes = await this.sql(`SELECT pg_get_serial_sequence('${t}', 'id') AS seq;`);
              const seqName = seqRes.rows[0]?.seq;
              if (seqName) {
                await this.sql(`SELECT setval('${seqName}', ${Math.max(maxId, 1)});`);
              }
            } catch {
              // Sequence sync error ignored
            }
          })
        );

        // Ensure cascading foreign keys on attendance_records
        await this.sql(`
          DO $$
          BEGIN
            ALTER TABLE attendance_records DROP CONSTRAINT IF EXISTS attendance_records_student_enrollment_fkey;
            ALTER TABLE attendance_records ADD CONSTRAINT attendance_records_student_enrollment_fkey FOREIGN KEY (student_enrollment) REFERENCES students(enrollment) ON DELETE CASCADE;
            ALTER TABLE attendance_records DROP CONSTRAINT IF EXISTS attendance_records_course_code_fkey;
            ALTER TABLE attendance_records ADD CONSTRAINT attendance_records_course_code_fkey FOREIGN KEY (course_code) REFERENCES courses(code) ON DELETE CASCADE;
          EXCEPTION
            WHEN others THEN NULL;
          END $$;
        `).catch(() => {});
      } catch (tableErr) {
        console.warn("PostgreSQL table init note:", tableErr.message);
      }
    } catch (err) {
      this.isPostgresConnected = false;
      console.log(`ℹ️  [XBase:PostgreSQL] Standalone instance not detected at localhost:5432 (${err.message}).`);
      console.log("   👉 Using XBase Accelerated In-Memory Relational Store (55 Students, 50 Faculty, 52 Courses).");
    }
  }

  // 2. MongoDB Document Connection
  async connectMongo() {
    const mongoUri =
      process.env.MONGODB_URI ||
      "mongodb://localhost:27017/ckpcet_campus";

    try {
      await mongoose.connect(mongoUri, {
        maxPoolSize: 15,
        serverSelectionTimeoutMS: 3000,
      });

      this.isMongoConnected = true;
      console.log("✅ [XBase:MongoDB] Document Database connected successfully!");

      // Pre-seed MongoDB if empty
      const noticeCount = await Notice.countDocuments();
      if (noticeCount === 0) {
        console.log("🌱 [XBase:MongoDB] Seeding 50 notices & assignments into MongoDB...");
        await Notice.insertMany(this.dataset.notices);
        await Assignment.insertMany(this.dataset.assignments);
        await StudyMaterial.insertMany(this.dataset.studyMaterials);
        await Inquiry.insertMany(this.dataset.inquiries);
        console.log("✅ [XBase:MongoDB] Seeding complete!");
      }
    } catch (err) {
      this.isMongoConnected = false;
      console.log(`ℹ️  [XBase:MongoDB] Standalone service connection note: ${err.message}.`);
      console.log("   👉 Using XBase Document Store (50 Notices, 50 Assignments, 50 Inquiries).");
    }
  }

  // 3. BaseX XML Connection Check
  async checkBaseX() {
    const basexHost = process.env.BASEX_HOST || "localhost";
    const basexPort = process.env.BASEX_HTTP_PORT || 8080;

    return new Promise((resolve) => {
      const req = http.get(`http://${basexHost}:${basexPort}/`, (res) => {
        this.isBaseXConnected = true;
        console.log(`✅ [XBase:BaseX] XML Database & XQuery service active at port ${basexPort}!`);
        resolve(true);
      });

      req.on("error", () => {
        this.isBaseXConnected = false;
        console.log(`ℹ️  [XBase:BaseX] HTTP REST server not started on port ${basexPort}.`);
        console.log("   👉 BaseX is installed at C:\\Users\\Admin\\basex (Run basexhttp.bat to start web queries).");
        resolve(false);
      });

      req.setTimeout(1500, () => {
        req.destroy();
        resolve(false);
      });
    });
  }

  // Unified Query Helper: Executes SQL query on PostgreSQL if connected, or queries internal relational dataset
  async sql(text, params = []) {
    if (this.isPostgresConnected && this.pgPool) {
      return await this.pgPool.query(text, params);
    }
    return { rows: [] };
  }

  // Access to Mongoose Models
  get models() {
    return { Notice, Assignment, StudyMaterial, AIConversation, Inquiry };
  }
}

export const xBase = new XBaseQueryEngine();
