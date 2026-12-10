import pg from "pg";
import mongoose from "mongoose";

const { Client } = pg;

async function updateFacultyName() {
  console.log("=================================================");
  console.log("Updating Faculty Name to 'Prof. Suhani Chauhan'");
  console.log("=================================================");

  // 1. PostgreSQL
  try {
    const c = new Client({
      connectionString: "postgresql://postgres:postgres@localhost:5432/ckpcet_campus"
    });
    await c.connect();
    console.log("Connected to PostgreSQL.");

    const uRes = await c.query(`
      UPDATE users 
      SET name = 'Prof. Suhani Chauhan' 
      WHERE name LIKE '%Suhani Chauhan%' OR faculty_id = 'CKP2022' OR email = 'suhani.chauhan@ckpcet.ac.in';
    `);
    console.log(`Updated users table: ${uRes.rowCount} rows.`);

    const fRes = await c.query(`
      UPDATE faculty 
      SET name = 'Prof. Suhani Chauhan' 
      WHERE name LIKE '%Suhani Chauhan%' OR faculty_id = 'CKP2022';
    `);
    console.log(`Updated faculty table: ${fRes.rowCount} rows.`);

    const dRes = await c.query(`
      UPDATE departments 
      SET hod_name = 'Prof. Suhani Chauhan' 
      WHERE hod_name LIKE '%Suhani Chauhan%';
    `);
    console.log(`Updated departments table: ${dRes.rowCount} rows.`);

    const cRes = await c.query(`
      UPDATE courses 
      SET faculty_name = 'Prof. Suhani Chauhan' 
      WHERE faculty_name LIKE '%Suhani Chauhan%' OR faculty_id = 'CKP2022';
    `);
    console.log(`Updated courses table: ${cRes.rowCount} rows.`);

    const sRes = await c.query(`
      UPDATE students 
      SET mentor_faculty = 'Prof. Suhani Chauhan (Asst. Professor IT)' 
      WHERE mentor_faculty LIKE '%Suhani Chauhan%';
    `);
    console.log(`Updated students mentor_faculty: ${sRes.rowCount} rows.`);

    const aRes = await c.query(`
      UPDATE attendance_records 
      SET marked_by_faculty = 'Prof. Suhani Chauhan' 
      WHERE marked_by_faculty LIKE '%Suhani Chauhan%';
    `);
    console.log(`Updated attendance_records: ${aRes.rowCount} rows.`);

    const verify = await c.query("SELECT id, name, role, email, faculty_id FROM users WHERE faculty_id = 'CKP2022' OR name LIKE '%Suhani%'");
    console.log("Verified Users:", verify.rows);

    const verifyFac = await c.query("SELECT faculty_id, name, designation, department_name FROM faculty WHERE faculty_id = 'CKP2022' OR name LIKE '%Suhani%'");
    console.log("Verified Faculty:", verifyFac.rows);

    await c.end();
  } catch (err) {
    console.error("PostgreSQL update error:", err.message);
  }

  // 2. MongoDB
  try {
    await mongoose.connect("mongodb://localhost:27017/ckpcet_campus");
    console.log("Connected to MongoDB.");

    const db = mongoose.connection.db;

    // Update assignments faculty
    const asgRes = await db.collection("assignments").updateMany(
      { faculty: { $regex: /Suhani Chauhan/i } },
      { $set: { faculty: "Prof. Suhani Chauhan" } }
    );
    console.log(`MongoDB assignments updated: ${asgRes.modifiedCount}`);

    // Update study materials
    const smRes = await db.collection("studymaterials").updateMany(
      { uploadedBy: { $regex: /Suhani Chauhan/i } },
      { $set: { uploadedBy: "Prof. Suhani Chauhan" } }
    );
    console.log(`MongoDB studymaterials updated: ${smRes.modifiedCount}`);

    await mongoose.disconnect();
  } catch (err) {
    console.error("MongoDB update error:", err.message);
  }

  console.log("=================================================");
  console.log("All Database updates finished successfully!");
  console.log("=================================================");
}

updateFacultyName().catch(console.error);
