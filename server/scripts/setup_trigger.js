import pg from "pg";

const { Client } = pg;

async function setup() {
  const c = new Client({
    connectionString: "postgresql://postgres:postgres@localhost:5432/ckpcet_campus"
  });
  await c.connect();
  console.log("Connected to PostgreSQL ckpcet_campus");

  // Create or replace function
  await c.query(`
    CREATE OR REPLACE FUNCTION reconcile_fee_payment()
    RETURNS TRIGGER AS $$
    DECLARE
        v_numeric_amount NUMERIC(10,2);
    BEGIN
        -- Convert amount to numeric safely
        v_numeric_amount := CAST(REPLACE(REPLACE(NEW.amount, '₹', ''), ',', '') AS NUMERIC(10,2));

        -- Update the student's fee account balance
        UPDATE fee_accounts
        SET paid_amount = paid_amount + v_numeric_amount,
            due_balance = GREATEST(term_fee - (paid_amount + v_numeric_amount), 0),
            status = CASE 
                WHEN (term_fee - (paid_amount + v_numeric_amount)) <= 0 THEN 'Paid'
                ELSE 'Partial'
            END,
            last_payment_date = NEW.date
        WHERE enrollment = NEW.enrollment;

        -- Update the students table fee_status flag
        UPDATE students
        SET fee_status = (SELECT status FROM fee_accounts WHERE enrollment = NEW.enrollment)
        WHERE enrollment = NEW.enrollment;

        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_after_fee_payment ON fee_transactions;

    CREATE TRIGGER trg_after_fee_payment
    AFTER INSERT ON fee_transactions
    FOR EACH ROW
    EXECUTE FUNCTION reconcile_fee_payment();
  `);

  console.log("✅ Trigger reconcile_fee_payment installed successfully on fee_transactions table!");
  await c.end();
}

setup().catch(err => {
  console.error("Setup error:", err);
  process.exit(1);
});
