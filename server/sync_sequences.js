import { xBase } from "./config/xbase.js";

async function syncSequences() {
  await xBase.init();
  if (!xBase.isPostgresConnected) {
    console.log("Not connected to PostgreSQL");
    process.exit(1);
  }

  const tables = [
    "departments",
    "faculty",
    "courses",
    "students",
    "placement_drives",
    "exam_results",
    "fee_accounts",
    "fee_transactions"
  ];

  for (const t of tables) {
    try {
      const maxRes = await xBase.sql(`SELECT COALESCE(MAX(id), 0) AS max_id FROM ${t};`);
      const maxId = parseInt(maxRes.rows[0].max_id);
      const seqNameRes = await xBase.sql(`SELECT pg_get_serial_sequence('${t}', 'id') AS seq;`);
      const seqName = seqNameRes.rows[0]?.seq;

      if (seqName) {
        const curValRes = await xBase.sql(`SELECT last_value FROM ${seqName};`);
        const curVal = curValRes.rows[0]?.last_value;
        console.log(`Table: ${t} | Max ID: ${maxId} | Seq (${seqName}) current: ${curVal}`);

        await xBase.sql(`SELECT setval('${seqName}', ${Math.max(maxId, 1)});`);
        console.log(`  -> Synced ${seqName} to ${Math.max(maxId, 1)}`);
      } else {
        console.log(`Table: ${t} has no serial sequence on id.`);
      }
    } catch (e) {
      console.warn(`Could not sync sequence for ${t}:`, e.message);
    }
  }

  process.exit(0);
}

syncSequences();
