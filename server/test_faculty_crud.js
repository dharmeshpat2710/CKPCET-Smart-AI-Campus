// Test script for Faculty CRUD endpoints
const BASE_URL = "http://localhost:5000/api/faculty";

async function runTests() {
  console.log("==================================================");
  console.log("      TESTING FACULTY PORTAL CRUD OPERATIONS      ");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      process.stdout.write(`Testing: ${name.padEnd(52, " ")} `);
      await fn();
      console.log("✅ PASSED");
      passed++;
    } catch (err) {
      console.log(`❌ FAILED: ${err.message}`);
      failed++;
    }
  }

  // 1. COURSES CRUD
  let testCourseCode = "TEST999";
  await test("1. Courses: GET /courses", async () => {
    const res = await fetch(`${BASE_URL}/courses`);
    const data = await res.json();
    if (!data.success || !Array.isArray(data.courses)) throw new Error("Failed to get courses");
  });

  await test("2. Courses: POST /courses (CREATE)", async () => {
    const res = await fetch(`${BASE_URL}/courses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: testCourseCode,
        name: "Automated Distributed Systems",
        semester: "Semester 7 (Information Technology)",
        schedule: "Tue, Thu",
        time: "11:00 AM - 12:00 PM",
        room: "LH-305",
        credits: 4,
      }),
    });
    const data = await res.json();
    if (!data.success || data.course?.code !== testCourseCode) throw new Error("Failed to create course");
  });

  await test("3. Courses: PUT /courses/:code (UPDATE)", async () => {
    const res = await fetch(`${BASE_URL}/courses/${testCourseCode}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Automated Distributed Cloud Systems",
        credits: 5,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to update course");
  });

  await test("4. Courses: DELETE /courses/:code (DELETE)", async () => {
    const res = await fetch(`${BASE_URL}/courses/${testCourseCode}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to delete course");
  });

  // 2. ATTENDANCE CRUD
  await test("5. Attendance: GET /attendance (ROSTER)", async () => {
    const res = await fetch(`${BASE_URL}/attendance?department=Information+Technology&semester=Semester+5&date=2026-09-26`);
    const data = await res.json();
    if (!data.success || !Array.isArray(data.roster)) throw new Error("Failed to get attendance roster");
  });

  await test("6. Attendance: POST /attendance (SAVE)", async () => {
    const res = await fetch(`${BASE_URL}/attendance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department: "Information Technology",
        semester: "Semester 5",
        subject: "Advanced DBMS (3150710)",
        date: "2026-09-26",
        attendance: {
          "240090116038": "Present",
          "240090116039": "Absent",
        },
      }),
    });
    const data = await res.json();
    if (!data.success || data.savedCount < 2) throw new Error("Failed to save attendance");
  });

  await test("7. Attendance: DELETE /attendance (RESET)", async () => {
    const res = await fetch(`${BASE_URL}/attendance?subject=Advanced+DBMS+(3150710)&date=2026-09-26`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to reset attendance");
  });

  // 3. STUDENT MARKS CRUD
  await test("8. Marks: GET /marks (ROSTER)", async () => {
    const res = await fetch(`${BASE_URL}/marks?semester=5&course=Advanced+DBMS+(3150710)&exam=Internal+Mid-Semester`);
    const data = await res.json();
    if (!data.success || !Array.isArray(data.marks)) throw new Error("Failed to get marks roster");
  });

  await test("9. Marks: POST /marks (SAVE)", async () => {
    const res = await fetch(`${BASE_URL}/marks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        semester: 5,
        course: "Advanced DBMS (3150710)",
        exam: "Internal Mid-Semester",
        marksList: [
          { roll: "240090116038", name: "Dharmesh Patel", marks: 28, grade: "AA", gp: 10, remarks: "Top Score" },
          { roll: "240090116039", name: "Rahul Shah", marks: 25, grade: "AB", gp: 9, remarks: "Very Good" },
        ],
      }),
    });
    const data = await res.json();
    if (!data.success || data.savedCount < 2) throw new Error("Failed to save marks");
  });

  await test("10. Marks: DELETE /marks (RESET)", async () => {
    const res = await fetch(`${BASE_URL}/marks?course=Advanced+DBMS+(3150710)&exam=Internal+Mid-Semester&enrollment=240090116039`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to reset marks");
  });

  // 4. ASSIGNMENTS CRUD
  let createdAsgId = null;
  await test("11. Assignments: GET /assignments", async () => {
    const res = await fetch(`${BASE_URL}/assignments`);
    const data = await res.json();
    if (!data.success || !Array.isArray(data.assignments)) throw new Error("Failed to get assignments");
  });

  await test("12. Assignments: POST /assignments (CREATE)", async () => {
    const res = await fetch(`${BASE_URL}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Test Problem Set 99: Cloud DB Sharding",
        course: "Advanced DBMS",
        dueDate: "2026-10-15",
        marks: "30 Marks",
        description: "Benchmark sharding strategies across distributed nodes.",
      }),
    });
    const data = await res.json();
    if (!data.success || !data.assignment) throw new Error("Failed to create assignment");
    createdAsgId = data.assignment.id || data.assignment.assignmentId;
  });

  await test("13. Assignments: PUT /assignments/:id (UPDATE)", async () => {
    const res = await fetch(`${BASE_URL}/assignments/${createdAsgId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Updated Problem Set 99: Cloud DB Sharding & Replication",
        marks: "25 Marks",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to update assignment");
  });

  await test("14. Assignments: DELETE /assignments/:id (DELETE)", async () => {
    const res = await fetch(`${BASE_URL}/assignments/${createdAsgId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to delete assignment");
  });

  // 5. STUDY MATERIALS CRUD
  let createdMatId = null;
  await test("15. Study Materials: GET /materials", async () => {
    const res = await fetch(`${BASE_URL}/materials`);
    const data = await res.json();
    if (!data.success || !Array.isArray(data.materials)) throw new Error("Failed to get materials");
  });

  await test("16. Study Materials: POST /materials (CREATE)", async () => {
    const res = await fetch(`${BASE_URL}/materials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Test Unit 5 Lecture Slides: Fault-Tolerant Consensus",
        course: "Advanced DBMS",
        type: "PPT",
        format: "PPT",
      }),
    });
    const data = await res.json();
    if (!data.success || !data.material) throw new Error("Failed to create material");
    createdMatId = data.material.id || data.material.materialId;
  });

  await test("17. Study Materials: PUT /materials/:id (UPDATE)", async () => {
    const res = await fetch(`${BASE_URL}/materials/${createdMatId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Updated Unit 5 Lecture Slides: Paxos & Raft Consensus",
        type: "PPT",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to update material");
  });

  await test("18. Study Materials: DELETE /materials/:id (DELETE)", async () => {
    const res = await fetch(`${BASE_URL}/materials/${createdMatId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.success) throw new Error("Failed to delete material");
  });

  console.log("\n==================================================");
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
