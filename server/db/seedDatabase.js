import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { generateSeedDataset } from "./seedGenerators.js";
import { Notice, Assignment, StudyMaterial, Inquiry } from "./mongoSchemas.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../.env") });

const { Pool } = pg;

async function seedDatabase() {
  console.log("==========================================================");
  console.log("🚀 CKPCET SMART CAMPUS DATABASE SEEDER (50-60 RECORDS EACH)");
  console.log("==========================================================");

  const dataset = generateSeedDataset();

  // ---------------------------------------------------------------------------
  // 1. SEED MONGODB (Non-Relational Collections)
  // ---------------------------------------------------------------------------
  const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/ckpcet_campus";
  console.log(`\n🍃 Connecting to MongoDB at: ${mongoUri}...`);

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log("✅ MongoDB Connected successfully!");

    // Clear old collections
    await Notice.deleteMany({});
    await Assignment.deleteMany({});
    await StudyMaterial.deleteMany({});
    await Inquiry.deleteMany({});

    // Bulk insert 50-60 records
    const insertedNotices = await Notice.insertMany(dataset.notices);
    const insertedAssignments = await Assignment.insertMany(dataset.assignments);
    const insertedMaterials = await StudyMaterial.insertMany(dataset.studyMaterials);
    const insertedInquiries = await Inquiry.insertMany(dataset.inquiries);

    console.log(`✅ MongoDB Seeded:`);
    console.log(`   • Notices:        ${insertedNotices.length} documents`);
    console.log(`   • Assignments:    ${insertedAssignments.length} documents`);
    console.log(`   • Study Materials: ${insertedMaterials.length} documents`);
    console.log(`   • Inquiries:      ${insertedInquiries.length} documents`);

    await mongoose.disconnect();
  } catch (err) {
    console.log(`⚠️  MongoDB Seeding Note: ${err.message}`);
    console.log(`   (XBase In-Memory Document store will be used automatically on server start)`);
  }

  // ---------------------------------------------------------------------------
  // 2. SEED POSTGRESQL (Relational Tables)
  // ---------------------------------------------------------------------------
  const pgUri =
    process.env.POSTGRES_URI ||
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/ckpcet_campus";

  console.log(`\n🐘 Connecting to PostgreSQL at: ${pgUri.replace(/:[^:@]+@/, ":***@")}...`);
  const isLocalPg = pgUri.includes("localhost") || pgUri.includes("127.0.0.1");
  const pool = new Pool({
    connectionString: pgUri,
    connectionTimeoutMillis: isLocalPg ? 5000 : 12000,
    ...(isLocalPg ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  try {
    const client = await pool.connect();
    console.log("✅ PostgreSQL Connected successfully!");

    // Run schema.sql
    const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
    await client.query(schemaSql);
    console.log("✅ PostgreSQL Schema DDL executed successfully!");

    // Seed Departments
    for (const d of dataset.departments) {
      await client.query(
        `INSERT INTO departments (id, code, name, hod_name, intake)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, hod_name = EXCLUDED.hod_name;`,
        [d.id, d.code, d.name, d.hod, d.intake]
      );
    }

    // Seed Users
    for (const u of dataset.users) {
      await client.query(
        `INSERT INTO users (id, email, password_hash, role, name, enrollment, faculty_id, department, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email;`,
        [u.id, u.email, u.password, u.role, u.name, u.enrollment || null, u.faculty_id || null, u.department || null, u.status || "Active"]
      );
    }

    // Seed Students (55)
    for (const s of dataset.students) {
      await client.query(
        `INSERT INTO students (enrollment, name, email, college_email, department_id, department_name, semester, division, batch, cpi, spi, cumulative_attendance, mobile, blood_group, admission_year, address, mentor_faculty, fee_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         ON CONFLICT (enrollment) DO UPDATE SET cpi = EXCLUDED.cpi, spi = EXCLUDED.spi;`,
        [s.enrollment, s.name, s.email, s.college_email, s.department_id, s.department_name, s.semester, s.division, s.batch, s.cpi, s.spi, s.cumulative_attendance, s.mobile, s.blood_group, s.admission_year, s.address, s.mentor_faculty, s.fee_status]
      );
    }

    // Seed Faculty (50)
    for (const f of dataset.faculty) {
      await client.query(
        `INSERT INTO faculty (faculty_id, name, designation, department_id, department_name, gtu_recognition, email, college_email, mobile, qualifications, experience_years, office_location, specialization, publications_count, patents_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         ON CONFLICT (faculty_id) DO UPDATE SET name = EXCLUDED.name, designation = EXCLUDED.designation;`,
        [f.faculty_id, f.name, f.designation, f.department_id, f.department_name, f.gtu_recognition, f.email, f.college_email, f.mobile, f.qualifications, f.experience_years, f.office_location, f.specialization, f.publications_count, f.patents_count]
      );
    }

    // Seed Courses (52)
    for (const c of dataset.courses) {
      await client.query(
        `INSERT INTO courses (code, name, short_name, credits, department_name, semester, faculty_name, faculty_id, schedule, room, total_lectures, completed_lectures, attendance_pct, progress_pct, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         ON CONFLICT (code) DO UPDATE SET progress_pct = EXCLUDED.progress_pct;`,
        [c.code, c.name, c.short_name, c.credits, c.department_name, c.semester, c.faculty_name, c.faculty_id, c.schedule, c.room, c.total_lectures, c.completed_lectures, c.attendance_pct, c.progress_pct, c.status]
      );
    }

    console.log(`✅ PostgreSQL Seeded:`);
    console.log(`   • Departments: ${dataset.departments.length} rows`);
    console.log(`   • Users:       ${dataset.users.length} rows`);
    console.log(`   • Students:    ${dataset.students.length} rows`);
    console.log(`   • Faculty:     ${dataset.faculty.length} rows`);
    console.log(`   • Courses:     ${dataset.courses.length} rows`);

    client.release();
    await pool.end();
  } catch (err) {
    console.log(`⚠️  PostgreSQL Seeding Note: ${err.message}`);
    console.log(`   (XBase In-Memory Relational store will be used automatically on server start)`);
  }

  console.log("\n==========================================================");
  console.log("✨ DATABASE SEEDING PROCESS COMPLETED FOR CKPCET CAMPUS!");
  console.log("==========================================================");
}

seedDatabase();
