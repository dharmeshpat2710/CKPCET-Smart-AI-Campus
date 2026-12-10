import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { Client } = require('pg');

async function run() {
  const c = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/ckpcet_campus'
  });
  await c.connect();

  const t1 = await c.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'fee_accounts'");
  console.log('fee_accounts columns:', t1.rows);
  const t2 = await c.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'fee_transactions'");
  console.log('fee_transactions columns:', t2.rows);
  const s = await c.query("SELECT enrollment, name, fee_status FROM students WHERE enrollment = '240090116038'");
  console.log('240090116038 in students:', s.rows);
  const r = await c.query("SELECT conname, contype FROM pg_constraint WHERE conrelid = 'fee_accounts'::regclass;");
  console.log('fee_accounts constraints:', r.rows);

  await c.end();
}

run().catch(console.error);
