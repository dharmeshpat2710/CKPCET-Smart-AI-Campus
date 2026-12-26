import { xBase } from "../config/xbase.js";

class CampusDataStore {
  constructor() {
    this.refresh();
  }

  refresh() {
    const ds = xBase.dataset;

    this.users = [...ds.users];
    this.students = [...ds.students];
    this.faculty = [...ds.faculty];
    this.courses = [...ds.courses];
    this.attendanceRecords = [...ds.attendanceRecords];
    this.examResults = [...ds.examResults];
    this.feeTransactions = [...ds.feeTransactions];
    this.notices = [...ds.notices];
    this.assignments = [...ds.assignments];
    this.studyMaterials = [...(ds.studyMaterials || [])];
    this.inquiries = [...ds.inquiries];
    this.evaluationMarks = [];

    this.departments = [
      { id: "IT01", code: "IT", name: "Information Technology", hod: "Dr. Chirag S. Patel", faculty: 14, students: 420, intake: 120, labs: 8 },
      { id: "CE02", code: "CE", name: "Computer Engineering", hod: "Dr. Anish H. Gandhi", faculty: 16, students: 510, intake: 150, labs: 10 },
      { id: "AI03", code: "AIML", name: "Artificial Intelligence & Data Science", hod: "Prof. Suhani Chauhan", faculty: 10, students: 240, intake: 60, labs: 6 },
      { id: "EC04", code: "EC", name: "Electronics & Communication", hod: "Dr. M. R. Bhatt", faculty: 10, students: 250, intake: 60, labs: 7 },
      { id: "EE05", code: "EE", name: "Electrical Engineering", hod: "Dr. K. N. Mistry", faculty: 9, students: 260, intake: 60, labs: 6 },
      { id: "ME06", code: "MECH", name: "Mechanical Engineering", hod: "Dr. B. C. Patel", faculty: 12, students: 320, intake: 90, labs: 9 },
      { id: "CL07", code: "CIVIL", name: "Civil Engineering", hod: "Dr. V. K. Joshi", faculty: 10, students: 280, intake: 60, labs: 7 }
    ];

    this.books = [
      { id: "BK101", isbn: "978-0073523323", title: "Database System Concepts (7th Edition)", author: "Abraham Silberschatz, Henry F. Korth", department: "Information Technology", available: 8, total: 12, shelf: "A2-Rack 04" },
      { id: "BK102", isbn: "978-0131103627", title: "The C Programming Language", author: "Brian W. Kernighan, Dennis M. Ritchie", department: "Computer Engineering", available: 14, total: 18, shelf: "A1-Rack 02" },
      { id: "BK103", isbn: "978-0262033848", title: "Introduction to Algorithms (CLRS 3rd Edition)", author: "Thomas H. Cormen, Charles E. Leiserson", department: "Information Technology", available: 5, total: 10, shelf: "A3-Rack 01" },
      { id: "BK104", isbn: "978-0134685991", title: "Effective Java (3rd Edition)", author: "Joshua Bloch", department: "Computer Engineering", available: 9, total: 12, shelf: "A2-Rack 08" },
      { id: "BK105", isbn: "978-0132350884", title: "Clean Code: A Handbook of Agile Software Craftsmanship", author: "Robert C. Martin", department: "Information Technology", available: 6, total: 8, shelf: "B1-Rack 03" },
      { id: "BK106", isbn: "978-0136042594", title: "Artificial Intelligence: A Modern Approach", author: "Stuart Russell, Peter Norvig", department: "Artificial Intelligence & Data Science", available: 7, total: 10, shelf: "C1-Rack 05" }
    ];

    this.placements = [
      { id: 1, company: "Tata Consultancy Services (TCS)", role: "System Engineer / Digital Specialist", package: "7.2 LPA", eligible: "IT, CE (Min 6.5 CPI)", date: "22 Jul 2026", status: "Open", registered: 112 },
      { id: 2, company: "Infosys", role: "Specialist Programmer", package: "6.0 LPA", eligible: "All Engineering Branches", date: "25 Jul 2026", status: "Open", registered: 145 },
      { id: 3, company: "Accenture", role: "Associate Software Engineer", package: "6.5 LPA", eligible: "IT, CE, AI", date: "28 Jul 2026", status: "Closed", registered: 98 },
      { id: 4, company: "Capgemini", role: "Senior Analyst", package: "5.5 LPA", eligible: "IT, CE, EC", date: "30 Jul 2026", status: "Upcoming", registered: 64 },
      { id: 5, company: "L&T Infotech", role: "Graduate Engineer Trainee", package: "6.2 LPA", eligible: "IT, CE, Mechanical, Civil", date: "05 Aug 2026", status: "Upcoming", registered: 80 }
    ];

    this.campusStats = {
      totalStudents: 2548,
      totalFaculty: this.faculty.length,
      engineeringDepartments: 7,
      revenueRealized: "₹11.77 Cr",
      averageAttendance: "88.6%",
      placementRate: "84.6%",
      highestPackage: "18.5 LPA (AWS)",
      averagePackage: "6.2 LPA",
      topRecruiters: ["TCS", "Infosys", "L&T Infotech", "Cognizant", "Adani AI Labs", "Sophos", "Reliance"],
    };

    // Base default student profile (linked to first test student)
    const s1 = this.students.find((s) => s.enrollment === "240090116038") || this.students[0] || {};
    this.studentProfile = {
      enrollment: "240090116038",
      name: s1.name || "Dharmesh Patel",
      email: s1.email || "dharmeshpat2710@gmail.com",
      collegeEmail: s1.college_email || "240090116038@ckpcet.ac.in",
      mobile: s1.mobile || "+91 98251 08121",
      department: s1.department_name || "Information Technology",
      semester: s1.semester || 5,
      division: s1.division || "A",
      batch: s1.batch || "A1",
      gtuInstituteCode: "009",
      acpcMeritRank: "2418",
      admissionCategory: "General / TFWS",
      currentSpi: s1.spi || 8.42,
      currentCpi: s1.cpi || 8.21,
      cumulativeAttendance: s1.cumulative_attendance || 86.4,
      feeStatus: s1.fee_status || "Paid",
      mentorFaculty: s1.mentor_faculty || "Prof. Suhani Chauhan (Asst. Professor IT)",
      bloodGroup: s1.blood_group || "O+",
      address: s1.address || "Surat, Gujarat, India",
      admissionYear: s1.admission_year || "2024",
      status: "Active Regular Student",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
    };

    // Base faculty profile
    const f1 = this.faculty.find(f => f.faculty_id === "CKP2022" || f.name.includes("Suhani")) || this.faculty[0] || {};
    this.facultyProfile = {
      facultyId: "CKP2022",
      name: "Prof. Suhani Chauhan",
      designation: f1.designation || "Assistant Professor",
      department: f1.department_name || "Information Technology",
      gtuRecognition: f1.gtu_recognition || "GTU-FAC-2022-114",
      email: "dharmeshpat2710@gmail.com",
      collegeEmail: "suhani.chauhan@ckpcet.ac.in",
      mobile: f1.mobile || "+91 98251 08121",
      qualifications: f1.qualifications || "Ph.D. (Computer Engineering), M.Tech (CSE), B.E. (IT)",
      experienceYears: f1.experience_years || 8,
      officeLocation: f1.office_location || "Room 204, Academic Block B, 2nd Floor",
      officeHours: "Mon-Fri: 11:30 AM – 01:00 PM & 03:00 PM – 04:15 PM",
      specialization: f1.specialization || "Computer Networks, Web Development, Cloud Computing & Distributed Systems",
      publicationsCount: f1.publications_count || 14,
      patentsCount: f1.patents_count || 2,
      fundedGrants: "₹12.0 Lakhs (GUJCOST & SSIP 2.0)",
    };

    // Attendance summary
    this.attendance = {
      overallPercentage: 86.4,
      totalLecturesHeld: 140,
      totalLecturesAttended: 121,
      gtu75Standing: "Compliant (Eligible for Exam Hall Ticket)",
      subjectWise: [
        { code: "3150710", subject: "Advanced DBMS", held: 36, attended: 32, percentage: 88.8, status: "Good" },
        { code: "3150711", subject: "Web App Development", held: 36, attended: 33, percentage: 91.6, status: "Good" },
        { code: "3150709", subject: "Computer Graphics", held: 32, attended: 27, percentage: 84.3, status: "Good" },
        { code: "3150703", subject: "Analysis of Algorithms", held: 36, attended: 29, percentage: 80.5, status: "Good" },
      ],
      detailedRecords: this.attendanceRecords,
    };

    // Results
    this.results = {
      enrollment: this.studentProfile.enrollment,
      cpi: this.studentProfile.currentCpi,
      semesters: [
        { semester: 1, spi: 8.12, cpi: 8.12, totalCredits: 22, earnedCredits: 22, status: "PASS", examSession: "Winter 2024" },
        { semester: 2, spi: 8.28, cpi: 8.20, totalCredits: 22, earnedCredits: 22, status: "PASS", examSession: "Summer 2025" },
        { semester: 3, spi: 8.05, cpi: 8.15, totalCredits: 24, earnedCredits: 24, status: "PASS", examSession: "Winter 2025" },
        { semester: 4, spi: 8.35, cpi: 8.21, totalCredits: 24, earnedCredits: 24, status: "PASS", examSession: "Summer 2026" },
      ],
      allRecords: this.examResults,
    };

    // Fees
    this.fees = {
      enrollment: this.studentProfile.enrollment,
      termFee: 46200,
      paidAmount: 46200,
      dueBalance: 0,
      status: "Paid",
      transactions: this.feeTransactions,
    };
  }

  getUsers() { return this.users; }

  findUserByEmail(email) {
    if (!email) return null;
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserByIdentifier(identifier, role = null) {
    if (!identifier) return null;
    const clean = identifier.trim().toLowerCase();

    if (role) {
      const roleMatch = this.users.find(
        (u) =>
          u.role === role &&
          ((u.email && u.email.toLowerCase() === clean) ||
            (u.secondaryEmail && u.secondaryEmail.toLowerCase() === clean) ||
            (u.secondary_email && u.secondary_email.toLowerCase() === clean) ||
            (u.enrollment && u.enrollment.toLowerCase() === clean) ||
            (u.facultyId && u.facultyId.toLowerCase() === clean) ||
            (u.faculty_id && u.faculty_id.toLowerCase() === clean) ||
            (u.adminId && u.adminId.toLowerCase() === clean) ||
            (u.admin_id && u.admin_id.toLowerCase() === clean))
      );
      if (roleMatch) return roleMatch;
    }

    return this.users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === clean) ||
        (u.secondaryEmail && u.secondaryEmail.toLowerCase() === clean) ||
        (u.secondary_email && u.secondary_email.toLowerCase() === clean) ||
        (u.enrollment && u.enrollment.toLowerCase() === clean) ||
        (u.facultyId && u.facultyId.toLowerCase() === clean) ||
        (u.faculty_id && u.faculty_id.toLowerCase() === clean) ||
        (u.adminId && u.adminId.toLowerCase() === clean) ||
        (u.admin_id && u.admin_id.toLowerCase() === clean)
    );
  }

  findUserById(id) {
    return this.users.find((u) => u.id === id);
  }

  addUser(user) {
    this.users.push(user);
    return user;
  }

  getStudents(filter = {}) {
    let result = this.students;
    if (filter.department) {
      result = result.filter((s) => s.department_name.toLowerCase().includes(filter.department.toLowerCase()));
    }
    if (filter.semester) {
      result = result.filter((s) => s.semester === parseInt(filter.semester));
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter((s) => s.name.toLowerCase().includes(q) || s.enrollment.includes(q));
    }
    return result;
  }

  getFacultyList(filter = {}) {
    let result = this.faculty;
    if (filter.department) {
      result = result.filter((f) => f.department_name.toLowerCase().includes(filter.department.toLowerCase()));
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter((f) => f.name.toLowerCase().includes(q) || f.faculty_id.toLowerCase().includes(q));
    }
    return result;
  }

  getStudentProfile(user) {
    if (!user) return this.studentProfile;
    const matched = this.students.find(
      (s) =>
        (user.enrollment && s.enrollment === user.enrollment) ||
        (user.email && s.email.toLowerCase() === user.email.toLowerCase())
    );

    if (matched) {
      return {
        enrollment: matched.enrollment,
        name: matched.name,
        email: matched.email,
        collegeEmail: matched.college_email,
        mobile: matched.mobile,
        department: matched.department_name,
        semester: matched.semester,
        division: matched.division,
        batch: matched.batch,
        gtuInstituteCode: "009",
        currentSpi: matched.spi,
        currentCpi: matched.cpi,
        cumulativeAttendance: matched.cumulative_attendance,
        feeStatus: matched.fee_status,
        mentorFaculty: matched.mentor_faculty,
        bloodGroup: matched.blood_group,
        address: matched.address,
        admissionYear: matched.admission_year,
        status: "Active Regular Student",
        avatar: user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
      };
    }

    return {
      ...this.studentProfile,
      enrollment: user.enrollment || this.studentProfile.enrollment,
      name: user.name || this.studentProfile.name,
      email: user.email || this.studentProfile.email,
      department: user.department || this.studentProfile.department,
    };
  }

  updateStudentProfile(updates) {
    this.studentProfile = { ...this.studentProfile, ...updates };
    return this.studentProfile;
  }

  getFacultyProfile(user = null) {
    if (!user) return this.facultyProfile;
    const targetFacId = String(user.facultyId || user.faculty_id || "").trim().toLowerCase();
    const targetEmail = String(user.email || "").trim().toLowerCase();
    const matched = this.faculty.find(
      (f) =>
        (targetFacId && String(f.faculty_id || "").toLowerCase() === targetFacId) ||
        (targetEmail &&
          (String(f.college_email || "").toLowerCase() === targetEmail ||
            String(f.email || "").toLowerCase() === targetEmail))
    );
    if (matched) {
      return {
        facultyId: matched.faculty_id,
        name: matched.name,
        designation: matched.designation || "",
        department: matched.department_name || "",
        gtuCode: matched.gtu_recognition || "",
        gtuRecognition: matched.gtu_recognition || "",
        email: matched.college_email || matched.email || "",
        collegeEmail: matched.college_email || "",
        mobile: matched.mobile || "",
        qualification: matched.qualifications || "",
        qualifications: matched.qualifications || "",
        specialization: matched.specialization || "",
        experienceYears: Number(matched.experience_years) || 0,
        experience: matched.experience_years ? `${matched.experience_years} Years` : "",
        office: matched.office_location || "",
        officeLocation: matched.office_location || "",
        publicationsCount: Number(matched.publications_count) || 0,
        patentsCount: Number(matched.patents_count) || 0,
      };
    }
    return {
      facultyId: user.facultyId || user.faculty_id || "",
      name: user.name || "",
      designation: user.designation || "",
      department: user.department || "",
      gtuCode: "",
      gtuRecognition: "",
      email: user.email || "",
      collegeEmail: user.email || "",
      mobile: user.mobile || "",
      qualification: "",
      qualifications: "",
      specialization: user.specialization || "",
      experienceYears: 0,
      experience: "",
      office: user.office || "",
      officeLocation: user.office || "",
      publicationsCount: 0,
      patentsCount: 0,
    };
  }

  updateFacultyProfile(updates) {
    this.facultyProfile = { ...this.facultyProfile, ...updates };
    return this.facultyProfile;
  }

  getCourses() { return this.courses; }

  addCourse(course) {
    this.courses.push(course);
    return course;
  }

  updateCourse(code, data) {
    const idx = this.courses.findIndex((c) => c.code === code);
    if (idx !== -1) {
      this.courses[idx] = { ...this.courses[idx], ...data };
      return this.courses[idx];
    }
    return null;
  }

  deleteCourse(code) {
    const idx = this.courses.findIndex((c) => c.code === code);
    if (idx !== -1) {
      return this.courses.splice(idx, 1)[0];
    }
    return null;
  }

  getAttendanceRecords(filter = {}) {
    let list = this.attendanceRecords;
    if (filter.session_date || filter.date) {
      const d = filter.session_date || filter.date;
      list = list.filter((r) => r.session_date === d);
    }
    if (filter.course_code || filter.subject) {
      const c = (filter.course_code || filter.subject).toLowerCase();
      list = list.filter(
        (r) =>
          (r.course_code && r.course_code.toLowerCase().includes(c)) ||
          (r.course_name && r.course_name.toLowerCase().includes(c))
      );
    }
    return list;
  }

  saveAttendanceSession(records) {
    if (!Array.isArray(records)) return { success: false };
    for (const rec of records) {
      const idx = this.attendanceRecords.findIndex(
        (r) =>
          r.student_enrollment === rec.student_enrollment &&
          r.session_date === rec.session_date &&
          (r.course_code === rec.course_code || r.course_name === rec.course_name)
      );
      if (idx !== -1) {
        this.attendanceRecords[idx] = { ...this.attendanceRecords[idx], ...rec };
      } else {
        this.attendanceRecords.push({
          id: this.attendanceRecords.length + 1,
          ...rec,
          created_at: new Date().toISOString(),
        });
      }

      // Update student's cumulative attendance in store
      const stu = this.students.find((s) => s.enrollment === rec.student_enrollment);
      if (stu) {
        const stuRecords = this.attendanceRecords.filter(
          (r) => r.student_enrollment === rec.student_enrollment
        );
        const presentCount = stuRecords.filter((r) => r.status === "Present").length;
        const total = Math.max(stuRecords.length, 1);
        stu.cumulative_attendance = Math.round((presentCount / total) * 100);
      }
    }
    return { success: true, count: records.length };
  }

  deleteAttendanceSession(courseCode, date) {
    this.attendanceRecords = this.attendanceRecords.filter(
      (r) =>
        !(
          r.session_date === date &&
          (r.course_code === courseCode || r.course_name === courseCode)
        )
    );
    return { success: true };
  }

  getEvaluationMarks(filter = {}) {
    let list = this.evaluationMarks;
    if (filter.semester) {
      list = list.filter((m) => parseInt(m.semester) === parseInt(filter.semester));
    }
    if (filter.course) {
      const q = filter.course.toLowerCase();
      list = list.filter(
        (m) =>
          (m.course_code && m.course_code.toLowerCase().includes(q)) ||
          (m.course_name && m.course_name.toLowerCase().includes(q))
      );
    }
    if (filter.component) {
      list = list.filter((m) => m.component === filter.component);
    }
    return list;
  }

  saveEvaluationMarks(marksList) {
    if (!Array.isArray(marksList)) return { success: false };
    for (const item of marksList) {
      const idx = this.evaluationMarks.findIndex(
        (m) =>
          m.enrollment === item.enrollment &&
          m.course_code === item.course_code &&
          m.component === item.component
      );
      if (idx !== -1) {
        this.evaluationMarks[idx] = {
          ...this.evaluationMarks[idx],
          ...item,
          updated_at: new Date().toISOString(),
        };
      } else {
        this.evaluationMarks.push({
          id: this.evaluationMarks.length + 1,
          ...item,
          updated_at: new Date().toISOString(),
        });
      }
    }
    return { success: true, count: marksList.length };
  }

  resetEvaluationMarks(filter = {}) {
    this.evaluationMarks = this.evaluationMarks.filter((m) => {
      if (filter.enrollment && m.enrollment === filter.enrollment) return false;
      if (
        filter.component &&
        m.component === filter.component &&
        (filter.course_code ? m.course_code === filter.course_code : true)
      ) {
        return false;
      }
      return true;
    });
    return { success: true };
  }

  getAttendance() { return this.attendance; }

  markAttendance(records) {
    return { success: true, updatedCount: records.length, timestamp: new Date().toISOString() };
  }

  getAssignments() { return this.assignments; }

  addAssignment(asg) {
    this.assignments.unshift(asg);
    return asg;
  }

  gradeAssignment(id, marks, feedback, studentEnrollment = null) {
    const asg = this.assignments.find((a) => String(a.assignmentId) === String(id) || String(a.id) === String(id));
    if (asg) {
      asg.marksObtained = marks;
      asg.feedback = feedback;
      asg.status = "Graded";
      if (!Array.isArray(asg.submissionsList)) asg.submissionsList = [];
      if (studentEnrollment) {
        const sub = asg.submissionsList.find((s) => s.roll === studentEnrollment);
        if (sub) {
          sub.grade = `${marks}/${asg.maxMarks || 30}`;
          sub.feedback = feedback;
          sub.status = "Graded";
        }
      }
    }
    return asg;
  }

  submitAssignment(id, submissionData) {
    const asg = this.assignments.find((a) => String(a.assignmentId) === String(id) || String(a.id) === String(id));
    if (asg) {
      asg.status = "Submitted";
      asg.submittedAt = new Date().toISOString();
      if (typeof submissionData === "string") {
        asg.fileUrl = submissionData;
      } else if (submissionData) {
        asg.fileUrl = submissionData.fileUrl || asg.fileUrl;
        if (!Array.isArray(asg.submissionsList)) asg.submissionsList = [];
        const roll = submissionData.roll || submissionData.studentEnrollment || "240090116038";
        const existingIdx = asg.submissionsList.findIndex((s) => s.roll === roll);
        const subItem = {
          id: existingIdx !== -1 ? asg.submissionsList[existingIdx].id : asg.submissionsList.length + 1,
          roll,
          name: submissionData.name || submissionData.studentName || "Dharmesh Patel",
          submittedAt: new Date().toLocaleDateString("en-IN"),
          file: submissionData.file || "Assignment_Solution.pdf",
          fileUrl: submissionData.fileUrl || "/uploads/assignment.pdf",
          grade: "Pending",
          feedback: submissionData.feedback || "",
          status: "Submitted",
        };
        if (existingIdx !== -1) {
          asg.submissionsList[existingIdx] = subItem;
        } else {
          asg.submissionsList.unshift(subItem);
        }
        asg.submissions = asg.submissionsList.length;
      }
    }
    return asg;
  }

  updateAssignment(id, updates) {
    const idx = this.assignments.findIndex(
      (a) => String(a.assignmentId) === String(id) || String(a.id) === String(id)
    );
    if (idx !== -1) {
      this.assignments[idx] = { ...this.assignments[idx], ...updates };
      return this.assignments[idx];
    }
    return null;
  }

  deleteAssignment(id) {
    const idx = this.assignments.findIndex(
      (a) => String(a.assignmentId) === String(id) || String(a.id) === String(id)
    );
    if (idx !== -1) {
      return this.assignments.splice(idx, 1)[0];
    }
    return null;
  }

  getStudyMaterials() {
    return this.studyMaterials;
  }

  addStudyMaterial(mat) {
    this.studyMaterials.unshift(mat);
    return mat;
  }

  updateStudyMaterial(id, updates) {
    const idx = this.studyMaterials.findIndex(
      (m) => String(m.materialId) === String(id) || String(m.id) === String(id)
    );
    if (idx !== -1) {
      this.studyMaterials[idx] = { ...this.studyMaterials[idx], ...updates };
      return this.studyMaterials[idx];
    }
    return null;
  }

  deleteStudyMaterial(id) {
    const idx = this.studyMaterials.findIndex(
      (m) => String(m.materialId) === String(id) || String(m.id) === String(id)
    );
    if (idx !== -1) {
      return this.studyMaterials.splice(idx, 1)[0];
    }
    return null;
  }

  getResults() { return this.results; }

  getFees() { return this.fees; }

  recordFeePayment(txn) {
    this.fees.transactions.unshift(txn);
    this.fees.dueBalance = 0;
    this.fees.status = "Paid";
    return this.fees;
  }

  getNotices() { return this.notices; }

  addNotice(notice) {
    this.notices.unshift(notice);
    return notice;
  }

  getCampusStats() { return this.campusStats; }

  getInquiries() { return this.inquiries; }

  addInquiry(inquiry) {
    this.inquiries.unshift(inquiry);
    return inquiry;
  }

  getDepartments() { return this.departments; }

  getBooks() { return this.books; }

  getPlacements() { return this.placements; }
}

export const campusStore = new CampusDataStore();
