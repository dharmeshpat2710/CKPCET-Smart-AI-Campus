const BASE_URL = "http://localhost:5000";

async function runTests() {
  console.log("==================================================");
  console.log("   CKPCET AI CAMPUS - FULL ADMIN CRUD SUITE       ");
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

  // 1. DEPARTMENT ADD
  await test("1. Add Department (Biotechnology Engineering)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/departments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "BT01",
        name: "Biotechnology Engineering",
        hod: "Dr. Aarti Patel",
        intake: 60,
        labs: 4,
        faculty: 8,
        students: 240,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/departments`);
    const getData = await getRes.json();
    const found = getData.departments?.find((d) => d.id === "BT01" || d.code === "BT01");
    if (!found) throw new Error("Added department not found in GET /departments");
  });

  // 2. FACULTY ADD
  await test("2. Add Faculty Member (Dr. Vikram Sarabhai)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/faculty`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "FAC9999",
        name: "Dr. Vikram Sarabhai",
        designation: "Professor",
        department: "Biotechnology Engineering",
        email: "vikram.s@ckpcet.ac.in",
        phone: "+91 99999 88888",
        subjects: "Bioinformatics & Genetics",
        status: "Active",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/faculty`);
    const getData = await getRes.json();
    const found = getData.faculty?.find((f) => f.faculty_id === "FAC9999" || f.id === "FAC9999");
    if (!found) throw new Error("Added faculty not found in GET /faculty");
  });

  // 3. COURSE ADD
  await test("3. Add Course (3150999 - Bioinformatics & Genetics)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/courses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "3150999",
        name: "Bioinformatics & Genetics",
        department: "Biotechnology Engineering",
        semester: 5,
        credits: 4,
        faculty: "Dr. Vikram Sarabhai",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/courses`);
    const getData = await getRes.json();
    const found = getData.courses?.find((c) => c.code === "3150999");
    if (!found) throw new Error("Added course not found in GET /courses");
  });

  // 4. STUDENT ADD
  await test("4. Add Student (220090119999 - Test Student Alpha)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrollment: "220090119999",
        name: "Test Student Alpha",
        department: "Biotechnology Engineering",
        semester: 5,
        division: "A",
        email: "alpha.test@ckpcet.ac.in",
        mobile: "+91 98251 99999",
        cpi: 8.85,
        attendance: 92,
        status: "Active",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/students`);
    const getData = await getRes.json();
    const found = getData.students?.find((s) => s.enrollment === "220090119999");
    if (!found) throw new Error("Added student not found in GET /students");
  });

  // 5. RESULT ADD / UPDATE
  await test("5. Add/Update Student Marksheet Result", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/results`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrollment: "220090119999",
        name: "Test Student Alpha",
        department: "Biotechnology Engineering",
        semester: 5,
        spi: "9.10",
        cpi: "8.95",
        status: "Distinction",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/results`);
    const getData = await getRes.json();
    const found = getData.results?.find((r) => r.enrollment === "220090119999");
    if (!found) throw new Error("Result record not found in GET /results");
    if (parseFloat(found.spi) !== 9.10) throw new Error(`Expected SPI 9.10, got ${found.spi}`);
  });

  // 6. FEE PAYMENT RECORD ADD / UPDATE
  await test("6. Add/Update Fee Payment Record", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/fees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrollment: "220090119999",
        name: "Test Student Alpha",
        department: "Biotechnology Engineering",
        semester: 5,
        total: "₹46,200",
        paid: "₹46,200",
        due: "₹0",
        status: "Paid",
        txnId: "TXN999999999",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/fees`);
    const getData = await getRes.json();
    const found = getData.fees?.find((f) => f.enrollment === "220090119999");
    if (!found) throw new Error("Fee record not found in GET /fees");
    if (found.status !== "Paid") throw new Error(`Expected Fee status Paid, got ${found.status}`);
  });

  // 7. LIBRARY BOOK ADD
  await test("7. Add Library Book (BK999 - Advanced Quantum Computing)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/library`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "BK999",
        isbn: "978-0123456789",
        title: "Advanced Quantum Computing",
        author: "Dr. Physicist",
        department: "Computer Engineering",
        available: 10,
        total: 10,
        shelf: "Q1-Rack 01",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/library`);
    const getData = await getRes.json();
    const found = getData.books?.find((b) => b.id === "BK999");
    if (!found) throw new Error("Book record not found in GET /library");
  });

  // 8. NOTICE PUBLISH (MongoDB)
  await test("8. Publish Circular Notice to MongoDB", async () => {
    const res = await fetch(`${BASE_URL}/api/notices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Grand Science & Tech Fest 2026",
        category: "Events",
        department: "Biotechnology Engineering",
        priority: "High",
        audience: "All",
        description: "Annual science festival registrations are now open.",
        isUrgent: false,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/notices`);
    const getData = await getRes.json();
    const found = getData.notices?.find((n) => n.title.includes("Grand Science & Tech Fest 2026"));
    if (!found) throw new Error("Notice record not found in GET /notices");
  });

  // 9. PLACEMENT DRIVE ADD
  await test("9. Add Placement Drive (Google DeepMind)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/placements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: "Google DeepMind",
        role: "AI Research Engineer",
        package: "28.0 LPA",
        eligible: "IT, CE, AI (Min 8.0 CPI)",
        date: "15 Oct 2026",
        status: "Open",
        registered: 45,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    const getRes = await fetch(`${BASE_URL}/api/admin/placements`);
    const getData = await getRes.json();
    const found = getData.placements?.find((p) => p.company === "Google DeepMind");
    if (!found) throw new Error("Placement drive not found in GET /placements");
  });

  // 10. CLEANUP TEST DATA
  console.log("\n--- Cleaning up temporary test records ---");
  await fetch(`${BASE_URL}/api/admin/students/220090119999`, { method: "DELETE" }).catch(() => {});
  await fetch(`${BASE_URL}/api/admin/faculty/FAC9999`, { method: "DELETE" }).catch(() => {});
  await fetch(`${BASE_URL}/api/admin/courses/3150999`, { method: "DELETE" }).catch(() => {});
  await fetch(`${BASE_URL}/api/admin/departments/BT01`, { method: "DELETE" }).catch(() => {});
  await fetch(`${BASE_URL}/api/admin/library/BK999`, { method: "DELETE" }).catch(() => {});

  console.log("\n==================================================");
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");

  process.exit(failed > 0 ? 1 : 0);
}

runTests();
