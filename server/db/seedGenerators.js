// =============================================================================
// CKPCET SMART CAMPUS DATA GENERATOR (50-60 RECORDS EACH)
// C.K. Pithawala College of Engineering & Technology, Surat (GTU Code 009)
// =============================================================================

const GUJARATI_FIRST_NAMES = [
  "Dharmesh", "Mokshil", "Fenil", "Parth", "Harsh", "Keval", "Aniket", "Bhavik", "Chirag", "Divyesh",
  "Hardik", "Jash", "Karan", "Manan", "Nirav", "Pranav", "Rohan", "Smit", "Tanmay", "Utsav",
  "Vatsal", "Yash", "Aayush", "Deep", "Meet", "Het", "Kush", "Shubh", "Dev", "Jay",
  "Aastha", "Dhara", "Heli", "Ishita", "Janvi", "Kavya", "Mansi", "Nidhi", "Pooja", "Riya",
  "Saloni", "Tanvi", "Urvi", "Vaishnavi", "Yesha", "Avani", "Bhumika", "Disha", "Khushi", "Meera",
  "Prachi", "Riddhi", "Sneha", "Twinkle", "Zeel"
];

const GUJARATI_LAST_NAMES = [
  "Patel", "Shah", "Jadav", "Jariwala", "Chauhan", "Desai", "Mehta", "Gajjar", "Prajapati", "Panchal",
  "Mistry", "Kansara", "Vashi", "Bhavsar", "Trivedi", "Joshi", "Bhatt", "Dave", "Pandya", "Shukla",
  "Modi", "Doshi", "Gandhi", "Kapadia", "Parekh", "Dalal", "Choksi", "Nanavati", "Marfatia", "Surati"
];

const DEPARTMENTS = [
  { id: 1, code: "IT", name: "Information Technology", hod: "Dr. Chirag S. Patel", intake: 120 },
  { id: 2, code: "CE", name: "Computer Engineering", hod: "Dr. Anish H. Gandhi", intake: 120 },
  { id: 3, code: "AIML", name: "Artificial Intelligence & Data Science", hod: "Prof. Suhani Chauhan", intake: 60 },
  { id: 4, code: "EC", name: "Electronics & Communication", hod: "Dr. M. R. Bhatt", intake: 60 },
  { id: 5, code: "EE", name: "Electrical Engineering", hod: "Dr. K. N. Mistry", intake: 60 },
  { id: 6, code: "MECH", name: "Mechanical Engineering", hod: "Dr. B. C. Patel", intake: 60 },
  { id: 7, code: "CIVIL", name: "Civil Engineering", hod: "Dr. V. K. Joshi", intake: 60 },
];

const GTU_COURSES_CATALOG = [
  { code: "3150710", name: "Advanced Database Management System", short: "ADBMS", sem: 5, dept: "Information Technology", credits: 5 },
  { code: "3150711", name: "Web Application Development", short: "WAD", sem: 5, dept: "Information Technology", credits: 5 },
  { code: "3150709", name: "Computer Graphics", short: "CG", sem: 5, dept: "Information Technology", credits: 4 },
  { code: "3150703", name: "Analysis & Design of Algorithms", short: "ADA", sem: 5, dept: "Information Technology", credits: 5 },
  { code: "3150712", name: "Computer Networks & Security", short: "CNS", sem: 5, dept: "Information Technology", credits: 4 },
  { code: "3160704", name: "Theory of Computation", short: "TOC", sem: 6, dept: "Computer Engineering", credits: 4 },
  { code: "3160715", name: "Data Warehousing & Data Mining", short: "DWDM", sem: 6, dept: "Computer Engineering", credits: 5 },
  { code: "3160716", name: "Mobile Computing & Wireless Comm", short: "MCWC", sem: 6, dept: "Computer Engineering", credits: 4 },
  { code: "3160717", name: "Artificial Intelligence & Expert Systems", short: "AI", sem: 6, dept: "Artificial Intelligence & Data Science", credits: 5 },
  { code: "3170701", name: "Information & Network Security", short: "INS", sem: 7, dept: "Information Technology", credits: 4 },
  { code: "3170710", name: "Cloud Infrastructure & Services", short: "CC", sem: 7, dept: "Information Technology", credits: 5 },
  { code: "3170720", name: "Deep Learning & Neural Networks", short: "DL", sem: 7, dept: "Artificial Intelligence & Data Science", credits: 5 },
  { code: "3170725", name: "Big Data Analytics & Spark", short: "BDA", sem: 7, dept: "Artificial Intelligence & Data Science", credits: 4 },
  { code: "3180701", name: "Distributed Systems & Edge Computing", short: "DSEC", sem: 8, dept: "Computer Engineering", credits: 4 },
  { code: "3180705", name: "Blockchain & Decentralized Apps", short: "BC", sem: 8, dept: "Information Technology", credits: 4 },
  { code: "3130702", name: "Data Structures & Applications", short: "DSA", sem: 3, dept: "Computer Engineering", credits: 5 },
  { code: "3130703", name: "Database Management Systems", short: "DBMS", sem: 3, dept: "Information Technology", credits: 5 },
  { code: "3140705", name: "Object Oriented Programming (Java)", short: "OOP-J", sem: 4, dept: "Computer Engineering", credits: 5 },
  { code: "3140707", name: "Operating Systems Architecture", short: "OS", sem: 4, dept: "Information Technology", credits: 4 },
  { code: "3140708", name: "Discrete Mathematics & Graph Theory", short: "DM", sem: 4, dept: "Information Technology", credits: 4 },
];

export function generateSeedDataset() {
  // 1. Generate 55 Students (Relational)
  const students = [];
  const users = [];

  // Seed primary known test users first
  users.push(
    {
      id: "usr_student_1",
      email: "dharmeshpat2710@gmail.com",
      secondary_email: "student@ckpcet.ac.in",
      password: "student123",
      role: "student",
      name: "Dharmesh Patel",
      enrollment: "240090116038",
      department: "Information Technology",
      status: "Active",
    },
    {
      id: "usr_student_2",
      email: "mokshil.ck2006@gmail.com",
      password: "student123",
      role: "student",
      name: "Mokshil Jadav",
      enrollment: "240090116028",
      department: "Information Technology",
      status: "Active",
    },
    {
      id: "usr_student_3",
      email: "jariwalafenil2005@gmail.com",
      secondary_email: "fenil.jariwala@ckpcet.ac.in",
      secondaryEmail: "fenil.jariwala@ckpcet.ac.in",
      password: "student123",
      role: "student",
      name: "Fenil Jariwala",
      enrollment: "240090116007",
      secondary_enrollment: "240090116017",
      department: "Information Technology",
      status: "Active",
    },
    {
      id: "usr_faculty_1",
      email: "suhani.chauhan@ckpcet.ac.in",
      secondary_email: "dharmeshpat2710@gmail.com",
      secondaryEmail: "dharmeshpat2710@gmail.com",
      password: "faculty123",
      role: "faculty",
      name: "Prof. Suhani Chauhan",
      faculty_id: "CKP2022",
      facultyId: "CKP2022",
      department: "Information Technology",
      status: "Active",
    },
    {
      id: "usr_admin_1",
      email: "admin@ckpcet.ac.in",
      secondary_email: "dharmeshpat2710@gmail.com",
      secondaryEmail: "dharmeshpat2710@gmail.com",
      password: "admin123",
      role: "admin",
      name: "Prof. S. R. Joshi",
      admin_id: "CKP100",
      adminId: "CKP100",
      enrollment: "CKP100",
      department: "Central Administration",
      status: "Active",
    }
  );

  for (let i = 1; i <= 55; i++) {
    const fn = GUJARATI_FIRST_NAMES[(i - 1) % GUJARATI_FIRST_NAMES.length];
    const ln = GUJARATI_LAST_NAMES[(i * 3) % GUJARATI_LAST_NAMES.length];
    let name = `${fn} ${ln}`;
    const enrNum = (240090116000 + i).toString();
    let dept = DEPARTMENTS[i % DEPARTMENTS.length];
    let sem = ((i % 8) + 1);
    let cpi = (7.0 + ((i * 13) % 29) / 10).toFixed(2);
    let spi = (7.2 + ((i * 17) % 27) / 10).toFixed(2);
    let att = (76 + (i * 7) % 22).toFixed(1);
    let mobile = `+91 ${9800000000 + i * 13421}`;
    let email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@ckpcet.ac.in`;
    let userId = `usr_student_${i}`;

    if (i === 38) {
      name = "Dharmesh Patel";
      email = "dharmeshpat2710@gmail.com";
      dept = DEPARTMENTS.find(d => d.name === "Information Technology") || dept;
      sem = 5;
      cpi = "8.21";
      spi = "8.42";
      att = "86.4";
      userId = "usr_student_1";
    } else if (i === 28) {
      name = "Mokshil Jadav";
      email = "mokshil.ck2006@gmail.com";
      dept = DEPARTMENTS.find(d => d.name === "Information Technology") || dept;
      sem = 5;
      cpi = "8.45";
      spi = "8.50";
      att = "89.2";
      userId = "usr_student_2";
    } else if (i === 7) {
      name = "Fenil Jariwala";
      email = "jariwalafenil2005@gmail.com";
      dept = DEPARTMENTS.find(d => d.name === "Information Technology") || dept;
      sem = 5;
      cpi = "8.12";
      spi = "8.20";
      att = "84.8";
      userId = "usr_student_3";
    }

    const studentObj = {
      id: i,
      user_id: userId,
      enrollment: enrNum,
      name,
      email,
      college_email: `${enrNum}@ckpcet.ac.in`,
      department_id: dept.id,
      department_name: dept.name,
      semester: sem,
      division: i % 2 === 0 ? "B" : "A",
      batch: i % 2 === 0 ? "B1" : "A1",
      cpi: parseFloat(cpi),
      spi: parseFloat(spi),
      cumulative_attendance: parseFloat(att),
      mobile,
      blood_group: ["A+", "B+", "O+", "AB+", "O-"][i % 5],
      admission_year: 2024 - Math.floor(sem / 2),
      address: `Surat, Gujarat - 39500${(i % 9) + 1}`,
      mentor_faculty: "Prof. Suhani Chauhan (Asst. Professor IT)",
      fee_status: i % 7 === 0 ? "Pending" : "Paid",
    };

    students.push(studentObj);

    if (i > 3 && i !== 7 && i !== 28 && i !== 38) {
      users.push({
        id: `usr_student_${i}`,
        email: studentObj.email,
        password: "student123",
        role: "student",
        name,
        enrollment: enrNum,
        department: dept.name,
        status: "Active",
      });
    }
  }

  // 2. Generate 50 Faculty (Relational)
  const faculty = [];
  const DESIGNATIONS = ["Professor & HOD", "Associate Professor", "Assistant Professor", "Senior Lecturer", "Research Lead"];
  for (let i = 1; i <= 50; i++) {
    if (i === 1) {
      const itDept = DEPARTMENTS.find((d) => d.code === "IT") || DEPARTMENTS[0];
      const facObj = {
        id: 1,
        user_id: "usr_faculty_1",
        faculty_id: "CKP2022",
        name: "Prof. Suhani Chauhan",
        designation: "Assistant Professor",
        department_id: itDept.id,
        department_name: itDept.name,
        gtu_recognition: "GTU-FAC-2022-114",
        email: "dharmeshpat2710@gmail.com",
        college_email: "suhani.chauhan@ckpcet.ac.in",
        mobile: "+91 98251 08121",
        qualifications: "Ph.D. (Computer Engineering), M.Tech (CSE), B.E. (IT)",
        experience_years: 8,
        office_location: "Room 204, Academic Block B, 2nd Floor",
        specialization: "Computer Networks, Web Development, Cloud Computing & Distributed Systems",
        publications_count: 14,
        patents_count: 2,
      };
      faculty.push(facObj);
      continue;
    }

    const fn = GUJARATI_FIRST_NAMES[(i * 4) % GUJARATI_FIRST_NAMES.length];
    const ln = GUJARATI_LAST_NAMES[(i * 2) % GUJARATI_LAST_NAMES.length];
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    const fid = `CKP_FAC_${100 + i}`;
    const name = `Prof. ${fn} ${ln}`;
    const facObj = {
      id: i,
      user_id: `usr_fac_${i}`,
      faculty_id: fid,
      name,
      designation: DESIGNATIONS[i % DESIGNATIONS.length],
      department_id: dept.id,
      department_name: dept.name,
      gtu_recognition: `GTU-REC-${2020 + (i % 6)}-${100 + i}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}@ckpcet.ac.in`,
      college_email: `${fid.toLowerCase()}@ckpcet.ac.in`,
      mobile: `+91 ${9725000000 + i * 8421}`,
      qualifications: i % 3 === 0 ? "Ph.D. (Engineering), M.Tech" : "M.Tech (GTU Gold Medalist), B.E.",
      experience_years: 4 + (i % 18),
      office_location: `Academic Block ${(i % 3) + 1}, Room ${200 + (i % 25)}`,
      specialization: ["Machine Learning & Computer Vision", "Cloud Architecture & DevSecOps", "VLSI & Embedded Systems", "Structural Dynamics", "Thermodynamics & CFD", "Power Electronics"][i % 6],
      publications_count: 5 + (i * 3) % 25,
      patents_count: i % 4 === 0 ? 2 : (i % 7 === 0 ? 1 : 0),
    };
    faculty.push(facObj);

    users.push({
      id: `usr_fac_${i}`,
      email: facObj.email,
      password: "faculty123",
      role: "faculty",
      name,
      faculty_id: fid,
      department: dept.name,
      status: "Active",
    });
  }

  // 3. Generate 52 Courses (Relational)
  const courses = [];
  let cIdx = 1;
  while (courses.length < 52) {
    const baseC = GTU_COURSES_CATALOG[(cIdx - 1) % GTU_COURSES_CATALOG.length];
    const numSuffix = Math.floor((cIdx - 1) / GTU_COURSES_CATALOG.length);
    const code = numSuffix === 0 ? baseC.code : (parseInt(baseC.code) + numSuffix * 10).toString();
    const assignedFac = faculty[(cIdx * 3) % faculty.length];
    courses.push({
      id: cIdx,
      code,
      name: numSuffix === 0 ? baseC.name : `${baseC.name} - Adv. Module ${numSuffix}`,
      short_name: numSuffix === 0 ? baseC.short : `${baseC.short}-${numSuffix}`,
      credits: baseC.credits,
      department_name: baseC.dept,
      semester: baseC.sem,
      faculty_name: assignedFac.name,
      faculty_id: assignedFac.faculty_id,
      schedule: "Mon, Wed, Fri (09:00 AM – 10:00 AM)",
      room: `LH-${300 + (cIdx % 15)}`,
      total_lectures: 36,
      completed_lectures: 26 + (cIdx % 8),
      attendance_pct: 82 + (cIdx % 14),
      progress_pct: 70 + (cIdx % 25),
      status: "In Progress",
    });
    cIdx++;
  }

  // 4. Generate 60 Attendance Records (Relational)
  const attendanceRecords = [];
  for (let i = 1; i <= 60; i++) {
    const st = students[(i - 1) % students.length];
    const crs = courses[(i * 2) % courses.length];
    attendanceRecords.push({
      id: i,
      course_code: crs.code,
      course_name: crs.name,
      student_enrollment: st.enrollment,
      student_name: st.name,
      session_date: `2026-08-${String((i % 28) + 1).padStart(2, "0")}`,
      time_slot: "09:00 AM - 10:00 AM",
      status: i % 9 === 0 ? "Absent" : "Present",
      marked_by_faculty: crs.faculty_name,
    });
  }

  // 5. Generate 55 Exam Results (Relational)
  const examResults = [];
  for (let i = 1; i <= 55; i++) {
    const st = students[i - 1];
    examResults.push({
      id: i,
      enrollment: st.enrollment,
      student_name: st.name,
      semester: st.semester,
      spi: st.spi,
      cpi: st.cpi,
      total_credits: 24,
      earned_credits: 24,
      status: "PASS",
      exam_session: "Summer 2026",
    });
  }

  // 6. Generate 50 Fee Accounts & Transactions (Relational)
  const feeTransactions = [];
  for (let i = 1; i <= 50; i++) {
    const st = students[i - 1];
    feeTransactions.push({
      id: i,
      enrollment: st.enrollment,
      student_name: st.name,
      txn_id: `TXN9843${20000 + i}`,
      amount: "₹46,200",
      date: `2026-07-${String((i % 25) + 1).padStart(2, "0")}`,
      mode: ["Online UPI (HDFC Gateway)", "Net Banking (SBI)", "Debit Card (ICICI)", "Campus Cash Counter"][i % 4],
      receipt_no: `CKPCET/FEE/2026/${2400 + i}`,
      status: "Success",
      term: `B.E. Semester ${st.semester} (Odd Term 2026-27)`,
    });
  }

  // 7. Generate 50 Notices (MongoDB Non-Relational)
  const notices = [];
  const NOTICE_CATEGORIES = ["Department", "Examination", "Placement", "Events", "Academic", "General"];
  for (let i = 1; i <= 50; i++) {
    notices.push({
      noticeId: i,
      refNo: `GTU/CIRC/${2026}/${4000 + i}`,
      title: [
        "NBA Tier-II Accreditation Compliance & Course File Audit",
        "Mid-Semester Internal Marks Entry Portal Opening",
        "Campus Placement Drive — Tata Consultancy Services (TCS Digital / Ninja)",
        "GTU Summer 2026 Final Exam Schedule Published",
        "HackCKPCET 2026 National Level Hackathon Registrations",
        "Expert Talk on Generative AI & LLM Systems",
        "Hostel Mess & Sports Complex Infrastructure Upgrade",
        "Blood Donation & Health Checkup Camp by NSS Unit",
        "Remedial Exam Schedule for Semesters 3 and 5",
        "Library Book Fair & IEEE Digital Xplore Training"
      ][(i - 1) % 10] + ` (Ref #${i})`,
      category: NOTICE_CATEGORIES[i % NOTICE_CATEGORIES.length],
      department: DEPARTMENTS[i % DEPARTMENTS.length].name,
      date: `${(i % 28) + 1} August 2026`,
      priority: i % 4 === 0 ? "High" : (i % 3 === 0 ? "Medium" : "Low"),
      target: i % 3 === 0 ? "faculty" : (i % 2 === 0 ? "student" : "all"),
      isUrgent: i % 5 === 0,
      description: `Official campus notice ref #${i}: Relevant stakeholders are requested to review the curricular and administrative guidelines for GTU academic compliance.`,
      tags: ["GTU", "Academic", "NBA", "CKPCET", "Circular"],
      attachments: [{ fileName: `Notice_Circular_${i}.pdf`, fileUrl: `/docs/notices/${i}.pdf`, fileSize: "1.2 MB" }],
      viewCount: 45 + (i * 11) % 400,
    });
  }

  // 8. Generate 50 Assignments (MongoDB Non-Relational)
  const assignments = [];
  const BLOOMS = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"];
  for (let i = 1; i <= 50; i++) {
    const crs = courses[(i - 1) % courses.length];
    assignments.push({
      assignmentId: `asg_${i}`,
      courseCode: crs.code,
      subject: crs.name,
      title: `Assignment ${((i - 1) % 5) + 1} — ${crs.short_name} Problem Solving & Analytical Case Study`,
      bloomTaxonomy: BLOOMS[i % BLOOMS.length],
      dueDate: `2026-09-${String((i % 25) + 1).padStart(2, "0")}`,
      maxMarks: 30,
      status: i % 3 === 0 ? "Graded" : (i % 2 === 0 ? "Submitted" : "Pending"),
      submittedAt: i % 2 === 0 ? `2026-08-${String((i % 20) + 1).padStart(2, "0")}T14:30:00Z` : null,
      marksObtained: i % 3 === 0 ? 24 + (i % 7) : null,
      feedback: i % 3 === 0 ? "Comprehensive solution with clean derivations and good test cases." : null,
      gradedBy: crs.faculty_name,
    });
  }

  // 9. Generate 50 Study Materials (MongoDB Non-Relational)
  const studyMaterials = [];
  const RES_TYPES = ["Lecture Notes", "PPT Slides", "GTU Lab Manual", "PYQ Question Paper", "Reference Solution"];
  for (let i = 1; i <= 50; i++) {
    const crs = courses[(i - 1) % courses.length];
    studyMaterials.push({
      materialId: `mat_${i}`,
      courseCode: crs.code,
      subject: crs.name,
      unitNumber: (i % 5) + 1,
      unitTitle: `Unit ${(i % 5) + 1}: Fundamental Principles & Core Concepts`,
      resourceType: RES_TYPES[i % RES_TYPES.length],
      title: `${crs.short_name} - Unit ${(i % 5) + 1} Comprehensive ${RES_TYPES[i % RES_TYPES.length]}`,
      fileUrl: `/downloads/materials/${crs.code}_unit_${(i % 5) + 1}.pdf`,
      fileSize: `${(2.1 + (i % 4) * 1.3).toFixed(1)} MB`,
      downloadCount: 120 + (i * 9) % 350,
      uploadedBy: crs.faculty_name,
    });
  }

  // 10. Generate 50 Public Inquiries (MongoDB Non-Relational)
  const inquiries = [];
  for (let i = 1; i <= 50; i++) {
    const fn = GUJARATI_FIRST_NAMES[(i * 5) % GUJARATI_FIRST_NAMES.length];
    const ln = GUJARATI_LAST_NAMES[(i * 7) % GUJARATI_LAST_NAMES.length];
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    inquiries.push({
      inquiryId: `INQ_2026_${1000 + i}`,
      name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}@gmail.com`,
      phone: `+91 ${9824000000 + i * 3141}`,
      programOfInterest: `B.E. ${dept.name}`,
      department: dept.name,
      subject: `Inquiry regarding ACPC Gujarat cutoff rank for ${dept.code}`,
      message: `Hello Admissions Desk, I secured GUJCET percentile 91.5 and would like to understand the admission process and scholarship opportunities for B.E. ${dept.name}.`,
      status: ["New", "In Review", "Contacted", "Closed"][i % 4],
      responseNote: i % 2 === 0 ? "Counselor dispatched ACPC brochure via WhatsApp." : null,
    });
  }

  return {
    departments: DEPARTMENTS,
    users,
    students,
    faculty,
    courses,
    attendanceRecords,
    examResults,
    feeTransactions,
    notices,
    assignments,
    studyMaterials,
    inquiries,
  };
}
