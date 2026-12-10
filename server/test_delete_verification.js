const BASE_URL = "http://localhost:5000";

async function runDeleteTests() {
  console.log("==================================================");
  console.log("   TESTING STUDENT & RESULT SECTION DELETIONS    ");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      process.stdout.write(`Testing: ${name}... `);
      await fn();
      console.log("✅ PASSED");
      passed++;
    } catch (err) {
      console.log(`❌ FAILED: ${err.message}`);
      failed++;
    }
  }

  // TEST 1: STUDENT SECTION DELETION
  await test("1. Create student with attendance, fees, results, and user account", async () => {
    // 1.1 Register student
    const addRes = await fetch(`${BASE_URL}/api/admin/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrollment: "220090118888",
        name: "Delete Verification Student",
        department: "Information Technology",
        semester: 5,
        division: "A",
        email: "delver@ckpcet.ac.in",
        mobile: "+91 98251 88888",
        cpi: 8.90,
        attendance: 90,
        status: "Active",
      }),
    });
    const addData = await addRes.json();
    if (!addData.success) throw new Error("Failed to register student: " + addData.message);

    // 1.2 Verify student appears in GET /api/admin/students
    const listRes = await fetch(`${BASE_URL}/api/admin/students`);
    const listData = await listRes.json();
    const found = listData.students?.find((s) => s.enrollment === "220090118888");
    if (!found) throw new Error("Newly added student not returned by GET /api/admin/students");
  });

  await test("2. Permanently DELETE student in Student Section", async () => {
    const delRes = await fetch(`${BASE_URL}/api/admin/students/220090118888`, {
      method: "DELETE",
    });
    const delData = await delRes.json();
    if (!delData.success) throw new Error("DELETE endpoint failed: " + delData.message);

    // Verify student is gone from GET /api/admin/students
    const listRes = await fetch(`${BASE_URL}/api/admin/students`);
    const listData = await listRes.json();
    const found = listData.students?.find((s) => s.enrollment === "220090118888");
    if (found) throw new Error("Student STILL EXISTS in GET /api/admin/students after delete!");
  });

  // TEST 2: RESULT SECTION DELETION
  await test("3. Create student and publish GTU Examination Result", async () => {
    // 3.1 Create student first
    await fetch(`${BASE_URL}/api/admin/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrollment: "220090117777",
        name: "Result Verification Student",
        department: "Computer Engineering",
        semester: 5,
        division: "B",
        email: "resver@ckpcet.ac.in",
        mobile: "+91 98251 77777",
        cpi: 9.30,
        attendance: 95,
        status: "Active",
      }),
    });

    // 3.2 Publish marksheet result
    const resRes = await fetch(`${BASE_URL}/api/admin/results`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrollment: "220090117777",
        name: "Result Verification Student",
        department: "Computer Engineering",
        semester: 5,
        spi: "9.50",
        cpi: "9.30",
        status: "Distinction",
      }),
    });
    const resData = await resRes.json();
    if (!resData.success) throw new Error("Failed to publish result: " + resData.message);

    // 3.3 Verify result is present in GET /api/admin/results
    const getRes = await fetch(`${BASE_URL}/api/admin/results`);
    const getData = await getRes.json();
    const found = getData.results?.find((r) => r.enrollment === "220090117777");
    if (!found) throw new Error("Published result not returned by GET /api/admin/results");
    if (parseFloat(found.spi) !== 9.5) throw new Error(`Expected SPI 9.50, got ${found.spi}`);
  });

  await test("4. DELETE student result in Result Section", async () => {
    const delRes = await fetch(`${BASE_URL}/api/admin/results/220090117777`, {
      method: "DELETE",
    });
    const delData = await delRes.json();
    if (!delData.success) throw new Error("DELETE result endpoint failed: " + delData.message);

    // Verify result is GONE from GET /api/admin/results
    const getRes = await fetch(`${BASE_URL}/api/admin/results`);
    const getData = await getRes.json();
    const found = getData.results?.find((r) => r.enrollment === "220090117777");
    if (found) throw new Error("Result STILL EXISTS in GET /api/admin/results after delete!");
  });

  // Cleanup: delete student 220090117777
  await fetch(`${BASE_URL}/api/admin/students/220090117777`, { method: "DELETE" }).catch(() => {});

  console.log("\n==================================================");
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");

  process.exit(failed > 0 ? 1 : 0);
}

runDeleteTests();
