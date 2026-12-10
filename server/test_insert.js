import { xBase } from "./config/xbase.js";

async function run() {
  await xBase.init();
  try {
    const res = await xBase.sql(
      "INSERT INTO departments (code, name, hod_name, intake, established_year) VALUES ($1, $2, $3, $4, 1998) ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, hod_name = EXCLUDED.hod_name, intake = EXCLUDED.intake;",
      ["TEST01", "Test Dept", "Dr. Test", 60]
    );
    console.log("SUCCESS INSERT:", res.rowCount);
    const check = await xBase.sql("SELECT * FROM departments WHERE code = 'TEST01';");
    console.log("CHECK RESULT:", check.rows);
  } catch (e) {
    console.error("REAL DEPT ERROR:", e);
  }
  process.exit(0);
}

run();
