import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { Client } = require('pg');

async function run() {
  const c = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/ckpcet_campus'
  });
  await c.connect();

  console.log("Connected to PostgreSQL");

  await c.query(`
    UPDATE students SET name = 'Dharmesh Patel', email = 'dharmeshpat2710@gmail.com', department_name = 'Information Technology', department_id = 1 WHERE enrollment = '240090116038';
    UPDATE students SET name = 'Mokshil Jadav', email = 'mokshil.ck2006@gmail.com', department_name = 'Information Technology', department_id = 1 WHERE enrollment = '240090116028';
    UPDATE students SET name = 'Fenil Jariwala', email = 'jariwalafenil2005@gmail.com', department_name = 'Information Technology', department_id = 1 WHERE enrollment = '240090116007';
    UPDATE users SET name = 'Dharmesh Patel', enrollment = '240090116038', email = 'dharmeshpat2710@gmail.com' WHERE id = 'usr_student_1';
    UPDATE users SET name = 'Mokshil Jadav', enrollment = '240090116028', email = 'mokshil.ck2006@gmail.com' WHERE id = 'usr_student_2';
    UPDATE users SET name = 'Fenil Jariwala', enrollment = '240090116007', email = 'jariwalafenil2005@gmail.com' WHERE id = 'usr_student_3';
    DELETE FROM users WHERE id IN ('usr_student_38', 'usr_student_28', 'usr_student_7');
  `);

  console.log("PostgreSQL updates executed successfully.");
  const sRes = await c.query("SELECT id, enrollment, name, email FROM students WHERE enrollment IN ('240090116038', '240090116028', '240090116007')");
  console.log("Updated Students:", sRes.rows);
  const uRes = await c.query("SELECT id, enrollment, name, email FROM users WHERE id IN ('usr_student_1', 'usr_student_2', 'usr_student_3') OR enrollment IN ('240090116038', '240090116028', '240090116007')");
  console.log("Updated Users:", uRes.rows);

  await c.end();
}

run().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
