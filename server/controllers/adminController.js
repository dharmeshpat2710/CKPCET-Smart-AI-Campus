import crypto from "crypto";
import { campusStore } from "../data/store.js";
import { xBase } from "../config/xbase.js";
import { Notice, Assignment, StudyMaterial, Inquiry } from "../db/mongoSchemas.js";
import {
  listTimetableSlots,
  createTimetableSlotWithClashCheck,
  updateTimetableSlotWithClashCheck,
  deleteTimetableSlotById,
  getCourseStudyMaterialsByCourseCode,
  checkFeeReminderCooldown,
  recordFeeReminderSent,
  getFeeReminderLogMap,
  recordAdminAuditLog,
  listAdminAuditLogs,
  getAdminLibraryOverview,
  createAdminLibraryBook,
  updateAdminLibraryBook,
  archiveAdminLibraryBook,
  issueBookToStudentInSqlite,
  returnBookFromStudentInSqlite,
  getAdminSystemSettings,
  updateAdminSystemSettings,
  exportPortalSqliteTables,
  restorePortalSqliteTables,
} from "../db/studentPortalSqlite.js";
import {
  exportPublicUpdatesRows,
  restorePublicUpdatesRows,
} from "../db/updatesSqlite.js";
import {
  createResetOtpSession,
  saveHashedPassword,
} from "../db/passwordResetSqlite.js";
import {
  sendPasswordResetOtpEmail,
  sendFeeReminderEmail,
} from "../services/emailService.js";

// 1. Get Real Database-Computed Campus Administrative Stats & Activity
export const getAdminStats = async (req, res) => {
  try {
    const stats = {
      totalStudents: 0,
      activeStudents: 0,
      inactiveStudents: 0,
      totalFaculty: 0,
      engineeringDepartments: 0,
      activeCourses: 0,
      feeCollected: 0,
      feeExpected: 0,
      feeCollectionPct: 0,
      paidFeeAccounts: 0,
      pendingFeeAccounts: 0,
      averageAttendancePct: null,
      attendanceRecordsCount: 0,
      averageCpi: null,
      gradedResultsCount: 0,
      libraryTitlesCount: 0,
      libraryCopiesCount: 0,
      placementDrivesCount: 0,
      openPlacementsCount: 0,
      noticesCount: 0,
      assignmentsCount: 0,
      totalInquiries: 0,
      unreadInquiries: 0,
    };
    const activities = [];

    if (xBase.isPostgresConnected) {
      const pgSummaryRes = await xBase.sql(`
        SELECT
          (SELECT COUNT(*)::int FROM students) AS total_students,
          (SELECT COUNT(*)::int FROM students s LEFT JOIN users u ON s.enrollment = u.enrollment WHERE COALESCE(s.status, u.status, 'Active') = 'Active') AS active_students,
          (SELECT COUNT(*)::int FROM students s LEFT JOIN users u ON s.enrollment = u.enrollment WHERE COALESCE(s.status, u.status, 'Active') <> 'Active') AS inactive_students,
          (SELECT COUNT(*)::int FROM faculty) AS total_faculty,
          (SELECT COUNT(*)::int FROM departments) AS total_departments,
          (SELECT COUNT(*)::int FROM courses) AS total_courses,
          (SELECT COUNT(*)::int FROM attendance_records) AS att_count,
          (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'Present') / NULLIF(COUNT(*), 0), 1) FROM attendance_records) AS avg_att,
          (SELECT COUNT(*)::int FROM exam_results) AS res_count,
          (SELECT ROUND(AVG(cpi)::numeric, 2) FROM exam_results) AS avg_res_cpi,
          (SELECT COUNT(*)::int FROM faculty_evaluation_marks) AS marks_count,
          (SELECT ROUND(AVG(gp)::numeric, 2) FROM faculty_evaluation_marks) AS avg_marks_gp,
          (SELECT COALESCE(SUM(paid_amount), 0) FROM fee_accounts) AS fee_collected,
          (SELECT COALESCE(SUM(term_fee), 0) FROM fee_accounts) AS fee_expected,
          (SELECT COUNT(*)::int FROM fee_accounts WHERE status = 'Paid') AS paid_accounts,
          (SELECT COUNT(*)::int FROM fee_accounts WHERE status <> 'Paid') AS pending_accounts,
          (SELECT COUNT(*)::int FROM library_books) AS lib_titles,
          (SELECT COALESCE(SUM(total), 0)::int FROM library_books) AS lib_copies,
          (SELECT COUNT(*)::int FROM placement_drives) AS placement_drives,
          (SELECT COUNT(*)::int FROM placement_drives WHERE status = 'Open') AS open_placements
      `);

      const row = pgSummaryRes?.rows?.[0] || {};
      stats.totalStudents = Number(row.total_students || 0);
      stats.activeStudents = Number(row.active_students || 0);
      stats.inactiveStudents = Number(row.inactive_students || 0);
      stats.totalFaculty = Number(row.total_faculty || 0);
      stats.engineeringDepartments = Number(row.total_departments || 0);
      stats.activeCourses = Number(row.total_courses || 0);
      stats.attendanceRecordsCount = Number(row.att_count || 0);
      stats.averageAttendancePct =
        row.avg_att !== null && row.avg_att !== undefined
          ? Number(row.avg_att)
          : null;

      const resCount = Number(row.res_count || 0);
      const marksCount = Number(row.marks_count || 0);
      stats.gradedResultsCount = resCount + marksCount;
      if (resCount > 0 && row.avg_res_cpi !== null) {
        stats.averageCpi = Number(row.avg_res_cpi);
      } else if (marksCount > 0 && row.avg_marks_gp !== null) {
        stats.averageCpi = Number(row.avg_marks_gp);
      }

      stats.feeCollected = Number(row.fee_collected || 0);
      stats.feeExpected = Number(row.fee_expected || 0);
      stats.paidFeeAccounts = Number(row.paid_accounts || 0);
      stats.pendingFeeAccounts = Number(row.pending_accounts || 0);
      stats.feeCollectionPct =
        stats.feeExpected > 0
          ? Math.min(100, Math.round((stats.feeCollected / stats.feeExpected) * 100))
          : 0;

      stats.libraryTitlesCount = Number(row.lib_titles || 0);
      stats.libraryCopiesCount = Number(row.lib_copies || 0);
      stats.placementDrivesCount = Number(row.placement_drives || 0);
      stats.openPlacementsCount = Number(row.open_placements || 0);

      // Recent real PostgreSQL audit events
      const [recentStu, recentTxns, recentAtt] = await Promise.all([
        xBase.sql(
          "SELECT name, enrollment, department_name, created_at FROM students ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 3;"
        ),
        xBase.sql(
          "SELECT txn_id, enrollment, amount, term, created_at FROM fee_transactions ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 3;"
        ),
        xBase.sql(
          "SELECT course_code, student_enrollment, status, created_at FROM attendance_records ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 3;"
        ),
      ]);

      for (const s of recentStu?.rows || []) {
        activities.push({
          id: `stu-${s.enrollment}`,
          category: "Admissions",
          text: `Student record: ${s.name} (${s.enrollment}) — ${s.department_name}`,
          timestamp: s.created_at || null,
        });
      }
      for (const t of recentTxns?.rows || []) {
        activities.push({
          id: `txn-${t.txn_id}`,
          category: "Accounts",
          text: `Fee payment ${t.txn_id}: ${t.enrollment} paid ${t.amount} (${t.term})`,
          timestamp: t.created_at || null,
        });
      }
      for (const a of recentAtt?.rows || []) {
        activities.push({
          id: `att-${a.course_code}-${a.student_enrollment}-${a.created_at}`,
          category: "Attendance",
          text: `Attendance recorded: ${a.course_code} · ${a.student_enrollment} marked ${a.status}`,
          timestamp: a.created_at || null,
        });
      }
    }

    if (xBase.isMongoConnected) {
      const [
        noticesCount,
        assignmentsCount,
        totalInquiries,
        unreadInquiries,
        recentNotices,
        recentInqs,
      ] = await Promise.all([
        Notice.countDocuments(),
        Assignment.countDocuments(),
        Inquiry.countDocuments(),
        Inquiry.countDocuments({ status: { $in: ["New", "In Review"] } }),
        Notice.find().sort({ createdAt: -1 }).limit(3).lean(),
        Inquiry.find().sort({ createdAt: -1 }).limit(3).lean(),
      ]);

      stats.noticesCount = Number(noticesCount || 0);
      stats.assignmentsCount = Number(assignmentsCount || 0);
      stats.totalInquiries = Number(totalInquiries || 0);
      stats.unreadInquiries = Number(unreadInquiries || 0);

      for (const n of recentNotices || []) {
        activities.push({
          id: `notice-${n.refNo || n._id}`,
          category: "Circulars",
          text: `Notice published: ${n.title}${n.refNo ? ` (${n.refNo})` : ""}`,
          timestamp: n.createdAt || null,
        });
      }
      for (const iq of recentInqs || []) {
        activities.push({
          id: `inq-${iq.inquiryId || iq._id}`,
          category: "Inquiries",
          text: `Public inquiry from ${iq.name} (${iq.subject || iq.programOfInterest || "General"})`,
          timestamp: iq.createdAt || null,
        });
      }
    }

    const sortedActivities = activities
      .sort((a, b) => {
        const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 8);

    res.json({ success: true, stats, activities: sortedActivities });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Helper: Compute real per-student CPI & Attendance map from PostgreSQL marks/results/attendance tables
async function computeStudentMetricsMaps() {
  const attendanceMap = new Map();
  const cpiMap = new Map();

  if (!xBase.isPostgresConnected) {
    return { attendanceMap, cpiMap };
  }

  const [attRes, resRes, marksRes] = await Promise.all([
    xBase.sql(`
      SELECT student_enrollment,
             COUNT(*)::int AS held,
             COUNT(*) FILTER (WHERE status = 'Present')::int AS present
      FROM attendance_records
      GROUP BY student_enrollment;
    `),
    xBase.sql(`
      SELECT DISTINCT ON (enrollment) enrollment, cpi
      FROM exam_results
      ORDER BY enrollment, semester DESC, id DESC;
    `),
    xBase.sql(`
      SELECT enrollment, ROUND(AVG(gp)::numeric, 2) AS avg_gp
      FROM faculty_evaluation_marks
      GROUP BY enrollment;
    `),
  ]);

  for (const r of attRes?.rows || []) {
    const held = Number(r.held || 0);
    const present = Number(r.present || 0);
    attendanceMap.set(
      String(r.student_enrollment),
      held > 0 ? Math.round((present / held) * 100) : 0
    );
  }

  for (const m of marksRes?.rows || []) {
    if (m.avg_gp !== null && m.avg_gp !== undefined) {
      cpiMap.set(String(m.enrollment), Number(m.avg_gp));
    }
  }

  for (const r of resRes?.rows || []) {
    if (r.cpi !== null && r.cpi !== undefined) {
      cpiMap.set(String(r.enrollment), Number(r.cpi));
    }
  }

  return { attendanceMap, cpiMap };
}

function formatStudentAdminRow(s, { attendanceMap, cpiMap }) {
  const enr = String(s.enrollment);
  const calcAtt = attendanceMap.has(enr) ? attendanceMap.get(enr) : 0;
  const calcCpi = cpiMap.has(enr) ? cpiMap.get(enr) : 0;
  return {
    id: s.id,
    enrollment: enr,
    name: s.name || "",
    email: s.college_email || s.email || "",
    department: s.department_name || s.department || "",
    semester: Number(s.semester) || 0,
    division: s.division || "A",
    mobile: String(s.mobile || "").trim(),
    status: s.resolved_status || s.status || "Active",
    cpi: Number.isFinite(calcCpi) ? calcCpi : 0,
    attendance: Number.isFinite(calcAtt) ? calcAtt : 0,
    fee_status: s.fee_status || "Pending",
  };
}

// 2. READ: Get Students (Paginated, Filtered, DB-Derived CPI/Attendance + DB Departments)
export const getAllStudents = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const department = String(req.query.department || "").trim();
    const statusFilter = String(req.query.status || "").trim();
    const rawLimit = req.query.limit;
    const isAllRequested = rawLimit === "all";
    const limit = isAllRequested
      ? 5000
      : Math.max(1, Math.min(100, parseInt(rawLimit, 10) || 10));
    const page = isAllRequested ? 1 : Math.max(1, parseInt(req.query.page, 10) || 1);

    let allRows = [];
    let departments = [];
    const metricsMaps = await computeStudentMetricsMaps();

    if (xBase.isPostgresConnected) {
      const [stuRes, deptRes] = await Promise.all([
        xBase.sql(`
          SELECT s.*, COALESCE(s.status, u.status, 'Active') AS resolved_status
          FROM students s
          LEFT JOIN users u ON s.enrollment = u.enrollment
          ORDER BY s.id ASC;
        `),
        xBase.sql("SELECT id, code, name FROM departments ORDER BY id ASC;"),
      ]);
      allRows = (stuRes?.rows || []).map((s) => formatStudentAdminRow(s, metricsMaps));
      departments = (deptRes?.rows || []).map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
      }));
    } else {
      allRows = (campusStore.getStudents({}) || []).map((s) =>
        formatStudentAdminRow(s, metricsMaps)
      );
      departments = (campusStore.getDepartments() || []).map((d, idx) => ({
        id: idx + 1,
        code: d.id || d.code,
        name: d.name,
      }));
    }

    const summary = {
      total: allRows.length,
      active: allRows.filter((s) => s.status === "Active").length,
      inactive: allRows.filter((s) => s.status !== "Active").length,
    };

    let filtered = allRows;
    if (department && department !== "All") {
      filtered = filtered.filter(
        (s) => s.department.toLowerCase() === department.toLowerCase()
      );
    }
    if (statusFilter && statusFilter !== "All") {
      filtered = filtered.filter(
        (s) => s.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }
    if (search) {
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.enrollment.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search) ||
          s.department.toLowerCase().includes(search)
      );
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;
    const pagedStudents = filtered.slice(offset, offset + limit);

    res.json({
      success: true,
      count: pagedStudents.length,
      total,
      page: safePage,
      limit,
      totalPages,
      summary,
      departments,
      students: pagedStudents,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. CREATE: Register New Student (Validated, no fake default CPI/Attendance/Mobile)
export const registerStudent = async (req, res) => {
  try {
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanEnrollment = String(req.body?.enrollment ?? "").trim();
    const cleanDept = String(req.body?.department ?? "").trim();
    const cleanEmail = String(req.body?.email ?? "").trim().toLowerCase();
    const cleanMobile = String(req.body?.mobile ?? "").trim();
    const semNum = parseInt(req.body?.semester, 10);
    const cleanDivision = String(req.body?.division || "A").trim().toUpperCase();
    const cleanStatus = req.body?.status === "Inactive" ? "Inactive" : "Active";

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Student full name is required (2 to 100 characters).",
      });
    }
    if (!/^[a-zA-Z0-9_-]{4,25}$/.test(cleanEnrollment)) {
      return res.status(400).json({
        success: false,
        message: "Enrollment number must be 4 to 25 alphanumeric characters.",
      });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid college email address.",
      });
    }
    if (!cleanDept) {
      return res.status(400).json({
        success: false,
        message: "Please select a department from the database list.",
      });
    }
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      return res.status(400).json({
        success: false,
        message: "Semester must be between 1 and 8.",
      });
    }
    if (cleanMobile && !/^[+0-9\s()-]{7,20}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number (7 to 20 characters).",
      });
    }

    if (xBase.isPostgresConnected) {
      const dupCheck = await xBase.sql(
        "SELECT enrollment FROM students WHERE enrollment = $1 LIMIT 1;",
        [cleanEnrollment]
      );
      if (dupCheck?.rows?.length > 0) {
        return res.status(409).json({
          success: false,
          message: `Student with enrollment ${cleanEnrollment} is already registered.`,
        });
      }

      const deptCheck = await xBase.sql(
        "SELECT id, name FROM departments WHERE lower(name) = lower($1) LIMIT 1;",
        [cleanDept]
      );
      const deptId = deptCheck?.rows?.[0]?.id || null;
      const resolvedDeptName = deptCheck?.rows?.[0]?.name || cleanDept;
      const userId = `USR_${cleanEnrollment}`;

      await xBase.sql(
        `INSERT INTO users (id, email, password_hash, role, name, enrollment, department, status)
         VALUES ($1, $2, 'student123', 'student', $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           email = EXCLUDED.email,
           department = EXCLUDED.department,
           status = EXCLUDED.status;`,
        [userId, cleanEmail, cleanName, cleanEnrollment, resolvedDeptName, cleanStatus]
      );

      await xBase.sql(
        `INSERT INTO students (
           user_id, enrollment, name, email, college_email, department_id, department_name,
           semester, division, batch, cpi, spi, cumulative_attendance, mobile, fee_status, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'A1', 0, 0, 0, $10, 'Pending', $11);`,
        [
          userId,
          cleanEnrollment,
          cleanName,
          cleanEmail,
          cleanEmail,
          deptId,
          resolvedDeptName,
          semNum,
          cleanDivision,
          cleanMobile,
          cleanStatus,
        ]
      );
    }

    const newStudent = {
      enrollment: cleanEnrollment,
      name: cleanName,
      email: cleanEmail,
      department: cleanDept,
      semester: semNum,
      division: cleanDivision,
      mobile: cleanMobile,
      status: cleanStatus,
      cpi: 0,
      attendance: 0,
    };

    return res.status(201).json({
      success: true,
      message: `Student ${cleanName} (${cleanEnrollment}) registered successfully.`,
      student: newStudent,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. UPDATE: Update Student Profile/Academic Placement (CPI & Attendance remain read-only)
export const updateStudent = async (req, res) => {
  try {
    const { enrollment } = req.params;
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanEmail = String(req.body?.email ?? "").trim().toLowerCase();
    const cleanMobile = String(req.body?.mobile ?? "").trim();
    const cleanDept = String(req.body?.department || req.body?.department_name || "").trim();
    const semNum = parseInt(req.body?.semester, 10);
    const cleanDivision = String(req.body?.division || "A").trim().toUpperCase();
    const cleanStatus = req.body?.status === "Inactive" ? "Inactive" : "Active";

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Student full name is required (2 to 100 characters).",
      });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid college email address.",
      });
    }
    if (!cleanDept) {
      return res.status(400).json({
        success: false,
        message: "Please select a department.",
      });
    }
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      return res.status(400).json({
        success: false,
        message: "Semester must be between 1 and 8.",
      });
    }
    if (cleanMobile && !/^[+0-9\s()-]{7,20}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number (7 to 20 characters).",
      });
    }

    if (xBase.isPostgresConnected) {
      const existingRes = await xBase.sql(
        "SELECT * FROM students WHERE enrollment = $1 LIMIT 1;",
        [enrollment]
      );
      if (!existingRes?.rows?.length) {
        return res.status(404).json({
          success: false,
          message: `Student with enrollment ${enrollment} not found.`,
        });
      }

      const deptCheck = await xBase.sql(
        "SELECT id, name FROM departments WHERE lower(name) = lower($1) LIMIT 1;",
        [cleanDept]
      );
      const deptId = deptCheck?.rows?.[0]?.id || existingRes.rows[0].department_id || null;
      const resolvedDeptName = deptCheck?.rows?.[0]?.name || cleanDept;

      await xBase.sql(
        `UPDATE students
         SET name = $1,
             email = $2,
             college_email = $3,
             department_id = $4,
             department_name = $5,
             semester = $6,
             division = $7,
             mobile = $8,
             status = $9
         WHERE enrollment = $10;`,
        [
          cleanName,
          cleanEmail,
          cleanEmail,
          deptId,
          resolvedDeptName,
          semNum,
          cleanDivision,
          cleanMobile,
          cleanStatus,
          enrollment,
        ]
      );

      await xBase.sql(
        `UPDATE users SET name = $1, email = $2, department = $3, status = $4 WHERE enrollment = $5;`,
        [cleanName, cleanEmail, resolvedDeptName, cleanStatus, enrollment]
      );

      const metricsMaps = await computeStudentMetricsMaps();
      const refreshed = await xBase.sql(
        "SELECT s.*, COALESCE(s.status, u.status, 'Active') AS resolved_status FROM students s LEFT JOIN users u ON s.enrollment = u.enrollment WHERE s.enrollment = $1 LIMIT 1;",
        [enrollment]
      );

      return res.json({
        success: true,
        message: `Student ${cleanName} (${enrollment}) updated successfully.`,
        student: formatStudentAdminRow(refreshed.rows[0], metricsMaps),
      });
    }

    return res.status(503).json({
      success: false,
      message: "Relational database not connected.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. DEACTIVATE (Replaces permanent delete so student history & records remain intact)
export const deleteStudent = async (req, res) => {
  try {
    const { enrollment } = req.params;
    if (!enrollment) {
      return res.status(400).json({
        success: false,
        message: "Enrollment number is required.",
      });
    }

    if (xBase.isPostgresConnected) {
      const existingRes = await xBase.sql(
        "SELECT enrollment, name, COALESCE(status, 'Active') AS status FROM students WHERE enrollment = $1 LIMIT 1;",
        [enrollment]
      );
      if (!existingRes?.rows?.length) {
        return res.status(404).json({
          success: false,
          message: `Student with enrollment ${enrollment} not found.`,
        });
      }

      const studentName = existingRes.rows[0].name;
      await xBase.sql(
        "UPDATE students SET status = 'Inactive' WHERE enrollment = $1;",
        [enrollment]
      );
      await xBase.sql(
        "UPDATE users SET status = 'Inactive' WHERE enrollment = $1 OR id = $2;",
        [enrollment, `USR_${enrollment}`]
      );

      return res.json({
        success: true,
        message: `Student ${studentName} (${enrollment}) deactivated.`,
        status: "Inactive",
      });
    }

    return res.status(503).json({
      success: false,
      message: "Relational database not connected.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. READ: Get All Faculty (PostgreSQL with DB departments & course counts)
function formatFacultyAdminRow(f, courseCountMap = new Map()) {
  const fid = String(f.faculty_id || f.id || "");
  return {
    id: fid,
    facultyId: fid,
    name: f.name || "",
    designation: f.designation || "",
    department: f.department_name || f.department || "",
    email: f.college_email || f.email || "",
    phone: String(f.mobile || f.phone || "").trim(),
    subjects: String(f.specialization || f.subjects || "").trim(),
    status: f.resolved_status || f.status || "Active",
    assignedCoursesCount: courseCountMap.get(fid.toLowerCase()) || 0,
  };
}

export const getAllFaculty = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const deptFilter = String(req.query.department || "").trim();
    const statusFilter = String(req.query.status || "").trim();

    let rows = [];
    let departments = [];
    const courseCountMap = new Map();

    if (xBase.isPostgresConnected) {
      const [facRes, deptRes, crsRes] = await Promise.all([
        xBase.sql(`
          SELECT f.*, COALESCE(f.status, u.status, 'Active') AS resolved_status
          FROM faculty f
          LEFT JOIN users u ON lower(f.faculty_id) = lower(u.faculty_id)
          ORDER BY f.id ASC;
        `),
        xBase.sql(
          "SELECT id, code, name, COALESCE(status, 'Active') AS status FROM departments ORDER BY id ASC;"
        ),
        xBase.sql(
          "SELECT faculty_id, COUNT(*)::int AS cnt FROM courses WHERE COALESCE(status, 'Active') <> 'Inactive' AND faculty_id IS NOT NULL GROUP BY faculty_id;"
        ),
      ]);

      for (const c of crsRes?.rows || []) {
        if (c.faculty_id) {
          courseCountMap.set(String(c.faculty_id).trim().toLowerCase(), Number(c.cnt || 0));
        }
      }
      rows = (facRes?.rows || []).map((f) => formatFacultyAdminRow(f, courseCountMap));
      departments = (deptRes?.rows || []).map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        status: d.status || "Active",
      }));
    } else {
      rows = (campusStore.getFacultyList({}) || []).map((f) =>
        formatFacultyAdminRow(f, courseCountMap)
      );
      departments = (campusStore.getDepartments() || []).map((d, idx) => ({
        id: idx + 1,
        code: d.code || d.id,
        name: d.name,
        status: "Active",
      }));
    }

    const summary = {
      total: rows.length,
      active: rows.filter((f) => f.status === "Active").length,
      inactive: rows.filter((f) => f.status !== "Active").length,
      departmentsCount: departments.filter((d) => d.status !== "Inactive").length,
    };

    let filtered = rows;
    if (deptFilter && deptFilter !== "All") {
      filtered = filtered.filter(
        (f) => f.department.toLowerCase() === deptFilter.toLowerCase()
      );
    }
    if (statusFilter && statusFilter !== "All") {
      filtered = filtered.filter(
        (f) => f.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }
    if (search) {
      filtered = filtered.filter(
        (f) =>
          f.name.toLowerCase().includes(search) ||
          f.id.toLowerCase().includes(search) ||
          f.department.toLowerCase().includes(search) ||
          f.email.toLowerCase().includes(search) ||
          f.subjects.toLowerCase().includes(search)
      );
    }

    res.json({
      success: true,
      count: filtered.length,
      summary,
      departments,
      faculty: filtered,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 7. Real Polyglot Backup (PostgreSQL + MongoDB + SQLite, zero secrets) & Transactional Restore
const PG_BACKUP_TABLES_ORDER = [
  "departments",
  "faculty",
  "courses",
  "students",
  "attendance_records",
  "exam_results",
  "faculty_evaluation_marks",
  "fee_transactions",
  "fee_accounts",
  "library_books",
  "placement_drives",
];

const PG_CONFLICT_TARGETS = {
  departments: "(id)",
  faculty: "(id)",
  courses: "(id)",
  students: "(id)",
  attendance_records: "(id)",
  exam_results: "(id)",
  faculty_evaluation_marks: "(id)",
  fee_transactions: "(id)",
  fee_accounts: "(id)",
  library_books: "(id)",
  placement_drives: "(id)",
};

const PG_SERIAL_SYNC_TABLES = [
  "departments",
  "faculty",
  "courses",
  "students",
  "attendance_records",
  "exam_results",
  "faculty_evaluation_marks",
  "fee_transactions",
  "fee_accounts",
  "placement_drives",
];

export const getDatabaseBackup = async (req, res) => {
  try {
    const actor = getAdminActor(req);

    // 1. PostgreSQL operational tables (explicitly EXCLUDES users credentials & password hashes)
    const postgresql = {};
    if (xBase.isPostgresConnected) {
      for (const tbl of PG_BACKUP_TABLES_ORDER) {
        const resRows = await xBase.sql(`SELECT * FROM ${tbl} ORDER BY id ASC;`);
        postgresql[tbl] = resRows?.rows || [];
      }
    }

    // 2. MongoDB operational collections (excludes chat transcripts / credentials)
    const mongodb = {};
    if (xBase.isMongoConnected) {
      const [notices, assignments, study_materials, inquiries] = await Promise.all([
        Notice.find({}).lean(),
        Assignment.find({}).lean(),
        StudyMaterial.find({}).lean(),
        Inquiry.find({}).lean(),
      ]);
      const stripMongoInternal = (docs) =>
        (docs || []).map(({ _id, __v, ...rest }) => rest);

      mongodb.notices = stripMongoInternal(notices);
      mongodb.assignments = stripMongoInternal(assignments);
      mongodb.study_materials = stripMongoInternal(study_materials);
      mongodb.inquiries = stripMongoInternal(inquiries);
    }

    // 3. Built-in SQLite operational tables (excludes auth_security.sqlite, auth_captchas.sqlite, OTPs, rate limits)
    const sqlite = {
      student_portal: exportPortalSqliteTables(),
      public_updates: exportPublicUpdatesRows(),
    };

    const data = { postgresql, mongodb, sqlite };
    const canonicalJson = JSON.stringify(data);
    const checksum = crypto.createHash("sha256").update(canonicalJson).digest("hex");

    const counts = {
      postgresql: Object.fromEntries(
        Object.entries(postgresql).map(([k, v]) => [k, v.length])
      ),
      mongodb: Object.fromEntries(
        Object.entries(mongodb).map(([k, v]) => [k, v.length])
      ),
      sqlitePortalTables: Object.fromEntries(
        Object.entries(sqlite.student_portal).map(([k, v]) => [k, v.length])
      ),
      sqlitePublicUpdates: sqlite.public_updates.length,
    };

    recordAdminAuditLog({
      domain: "system",
      entityId: "BACKUP",
      action: "EXPORT_BACKUP",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `Exported polyglot database backup (SHA-256: ${checksum.slice(0, 12)}...)`,
      afterData: { checksum, counts },
    });

    res.json({
      success: true,
      backup: {
        schemaVersion: "ckpcet-polyglot-backup-v1",
        institution: "C.K. Pithawala College of Engineering & Technology, Surat",
        gtuInstituteCode: "009",
        timestamp: new Date().toISOString(),
        exportedBy: `${actor.name} (${actor.id})`,
        excludedSecrets: [
          "postgresql.users (password_hash credentials)",
          "server/db/auth_security.sqlite (salted hashes & reset OTPs)",
          "server/db/auth_captchas.sqlite (transient CAPTCHA tokens)",
          "email_change_otps / rate_limits / server .env keys",
        ],
        checksumAlgorithm: "sha256",
        checksum,
        counts,
        data,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const restoreDatabaseBackup = async (req, res) => {
  try {
    const actor = getAdminActor(req);
    const payload = req.body?.backup || req.body;

    if (!payload || payload.schemaVersion !== "ckpcet-polyglot-backup-v1" || !payload.data) {
      return res.status(400).json({
        success: false,
        message: "Invalid backup file format. Expected ckpcet-polyglot-backup-v1 JSON snapshot.",
      });
    }

    const expectedChecksum = crypto
      .createHash("sha256")
      .update(JSON.stringify(payload.data))
      .digest("hex");
    if (!payload.checksum || payload.checksum !== expectedChecksum) {
      return res.status(400).json({
        success: false,
        message: "Backup checksum verification failed. File may be corrupted or modified.",
      });
    }

    const restored = { postgresql: {}, mongodb: {}, sqlite: {} };

    // 1. Transactional PostgreSQL upsert restore (preserves existing users/credentials untouched)
    if (xBase.isPostgresConnected && payload.data.postgresql) {
      const client = await xBase.pgPool.connect();
      try {
        await client.query("BEGIN");
        for (const tbl of PG_BACKUP_TABLES_ORDER) {
          const rows = Array.isArray(payload.data.postgresql[tbl])
            ? payload.data.postgresql[tbl]
            : [];
          if (rows.length === 0) {
            restored.postgresql[tbl] = 0;
            continue;
          }

          const colsMeta = await client.query(
            "SELECT column_name FROM information_schema.columns WHERE table_name = $1",
            [tbl]
          );
          const validColSet = new Set(colsMeta.rows.map((r) => r.column_name));
          const conflictTarget = PG_CONFLICT_TARGETS[tbl] || "(id)";

          let count = 0;
          for (const row of rows) {
            if (!row || typeof row !== "object") continue;
            const cols = Object.keys(row).filter((c) => validColSet.has(c));
            if (cols.length === 0) continue;

            const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(", ");
            const updateCols = cols.filter((c) => c !== "id");
            const updateClause =
              updateCols.length > 0
                ? updateCols.map((c) => `${c} = EXCLUDED.${c}`).join(", ")
                : "id = EXCLUDED.id";

            const sql = `INSERT INTO ${tbl} (${cols.join(", ")}) VALUES (${placeholders}) ON CONFLICT ${conflictTarget} DO UPDATE SET ${updateClause};`;
            const values = cols.map((c) => (row[c] === undefined ? null : row[c]));
            await client.query(sql, values);
            count += 1;
          }
          restored.postgresql[tbl] = count;
        }

        for (const t of PG_SERIAL_SYNC_TABLES) {
          const seqRes = await client.query(
            `SELECT pg_get_serial_sequence('${t}', 'id') AS seq;`
          );
          const seqName = seqRes.rows[0]?.seq;
          if (seqName) {
            const maxRes = await client.query(`SELECT COALESCE(MAX(id), 0) AS max_id FROM ${t};`);
            const maxId = parseInt(maxRes.rows[0]?.max_id || 0, 10);
            await client.query(`SELECT setval($1, $2);`, [seqName, Math.max(maxId, 1)]);
          }
        }
        await client.query("COMMIT");
      } catch (pgErr) {
        await client.query("ROLLBACK").catch(() => {});
        throw new Error(`PostgreSQL restore rolled back: ${pgErr.message}`);
      } finally {
        client.release();
      }
    }

    // 2. MongoDB upsert restore
    if (xBase.isMongoConnected && payload.data.mongodb) {
      const m = payload.data.mongodb;
      const upsertCollection = async (Model, docs, keyField) => {
        if (!Array.isArray(docs) || docs.length === 0) return 0;
        const ops = docs
          .filter((d) => d && d[keyField] !== undefined && d[keyField] !== null)
          .map((d) => {
            const clean = { ...d };
            delete clean._id;
            delete clean.__v;
            return {
              updateOne: {
                filter: { [keyField]: clean[keyField] },
                update: { $set: clean },
                upsert: true,
              },
            };
          });
        if (ops.length === 0) return 0;
        await Model.bulkWrite(ops, { ordered: false });
        return ops.length;
      };

      restored.mongodb.notices = await upsertCollection(Notice, m.notices, "noticeId");
      restored.mongodb.assignments = await upsertCollection(Assignment, m.assignments, "assignmentId");
      restored.mongodb.study_materials = await upsertCollection(StudyMaterial, m.study_materials, "materialId");
      restored.mongodb.inquiries = await upsertCollection(Inquiry, m.inquiries, "inquiryId");
    }

    // 3. SQLite transactional restore
    if (payload.data.sqlite) {
      if (payload.data.sqlite.student_portal) {
        restored.sqlite.student_portal = restorePortalSqliteTables(
          payload.data.sqlite.student_portal
        );
      }
      if (Array.isArray(payload.data.sqlite.public_updates)) {
        restored.sqlite.public_updates = restorePublicUpdatesRows(
          payload.data.sqlite.public_updates
        );
      }
    }

    recordAdminAuditLog({
      domain: "system",
      entityId: "RESTORE",
      action: "RESTORE_BACKUP",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `Restored verified backup snapshot (timestamp: ${payload.timestamp}, SHA-256: ${expectedChecksum.slice(0, 12)}...)`,
      afterData: restored,
    });

    return res.json({
      success: true,
      message: "Database backup verified (SHA-256) and restored across active engines.",
      restored,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 7B. Persisted Admin Settings (Database-backed functional toggles only)
export const getAdminSettings = (req, res) => {
  try {
    const settings = getAdminSystemSettings();
    return res.json({
      success: true,
      settings,
      databasesInUse: {
        postgresql: xBase.isPostgresConnected,
        mongodb: xBase.isMongoConnected,
        sqlite: ["student_portal.sqlite", "public_updates.sqlite", "auth_security.sqlite", "auth_captchas.sqlite"],
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminSettings = (req, res) => {
  try {
    const actor = getAdminActor(req);
    const { academicSession, feeReminderEmailsEnabled, inquiryEmailsEnabled } = req.body;
    const before = getAdminSystemSettings();
    const result = updateAdminSystemSettings({
      academicSession,
      feeReminderEmailsEnabled,
      inquiryEmailsEnabled,
      updatedBy: `${actor.name} (${actor.id})`,
    });

    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    recordAdminAuditLog({
      domain: "system",
      entityId: "SETTINGS",
      action: "UPDATE_SETTINGS",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `Updated institutional settings (Session: ${result.settings.academicSession}, Fee Reminder Emails: ${result.settings.feeReminderEmailsEnabled ? "On" : "Off"}, Inquiry Emails: ${result.settings.inquiryEmailsEnabled ? "On" : "Off"})`,
      beforeData: before,
      afterData: result.settings,
    });

    return res.json({
      success: true,
      message: "Institutional settings saved and verified in database.",
      settings: result.settings,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 8. FACULTY CRUD OPERATIONS (Server ID + Email OTP Password Onboarding)
// ==========================================
const ALLOWED_FACULTY_STATUSES = ["Active", "On Leave", "Inactive"];
const EMAIL_CHECK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHECK = /^[+0-9\s()-]{7,20}$/;

async function generateServerFacultyId() {
  let existingIds = [];
  if (xBase.isPostgresConnected) {
    const r = await xBase.sql("SELECT faculty_id FROM faculty;");
    existingIds = (r?.rows || []).map((x) => String(x.faculty_id || "").trim());
  } else {
    existingIds = (campusStore.faculty || []).map((x) =>
      String(x.faculty_id || x.id || "").trim()
    );
  }

  const usedSet = new Set(existingIds.map((id) => id.toUpperCase()));
  let maxSeq = 1000;
  for (const id of existingIds) {
    const m = id.match(/^FAC(\d+)$/i);
    if (m) {
      const n = Number(m[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  let candidate = `FAC${maxSeq + 1}`;
  while (usedSet.has(candidate.toUpperCase())) {
    maxSeq += 1;
    candidate = `FAC${maxSeq + 1}`;
  }
  return candidate;
}

export const addFaculty = async (req, res) => {
  try {
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanDept = String(req.body?.department ?? "").trim();
    const cleanDesignation = String(req.body?.designation ?? "").trim();
    const cleanEmail = String(req.body?.email ?? "").trim().toLowerCase();
    const cleanPhone = String(req.body?.phone ?? req.body?.mobile ?? "").trim();
    const cleanSubjects = String(req.body?.subjects ?? req.body?.specialization ?? "").trim();
    const cleanStatus = ALLOWED_FACULTY_STATUSES.includes(req.body?.status)
      ? req.body.status
      : "Active";

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Faculty name must be between 2 and 100 characters.",
      });
    }
    if (!cleanDept) {
      return res.status(400).json({
        success: false,
        message: "Please select a department from the database.",
      });
    }
    if (cleanDesignation.length < 2 || cleanDesignation.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid designation.",
      });
    }
    if (!cleanEmail || cleanEmail.length > 150 || !EMAIL_CHECK.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid official email address.",
      });
    }
    if (cleanPhone && !PHONE_CHECK.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number (7 to 20 characters).",
      });
    }
    if (cleanSubjects.length > 250) {
      return res.status(400).json({
        success: false,
        message: "Subjects/specialization must be 250 characters or fewer.",
      });
    }

    let deptId = null;
    let resolvedDeptName = cleanDept;

    if (xBase.isPostgresConnected) {
      const deptRes = await xBase.sql(
        "SELECT id, name, COALESCE(status, 'Active') AS status FROM departments WHERE lower(name) = lower($1) LIMIT 1;",
        [cleanDept]
      );
      if (!deptRes?.rows?.length) {
        return res.status(400).json({
          success: false,
          message: `Department "${cleanDept}" was not found in the database.`,
        });
      }
      if (deptRes.rows[0].status === "Inactive") {
        return res.status(400).json({
          success: false,
          message: `Department "${deptRes.rows[0].name}" is currently inactive.`,
        });
      }
      deptId = deptRes.rows[0].id;
      resolvedDeptName = deptRes.rows[0].name;

      const dupEmail = await xBase.sql(
        "SELECT id FROM users WHERE lower(email) = lower($1) UNION SELECT id::text FROM faculty WHERE lower(email) = lower($1) OR lower(college_email) = lower($1) LIMIT 1;",
        [cleanEmail]
      );
      if (dupEmail?.rows?.length > 0) {
        return res.status(409).json({
          success: false,
          message: `A user or faculty account with email "${cleanEmail}" already exists.`,
        });
      }
    }

    // Generate unique Faculty ID strictly on the server
    const fid = await generateServerFacultyId();
    const userId = `USR_${fid}`;

    // Store an unguessable salted hash initially so faculty must set their own password via Email OTP
    const initialRandomSecret = crypto.randomBytes(24).toString("hex");
    const hashedSecret = saveHashedPassword(userId, initialRandomSecret);

    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `INSERT INTO users (id, email, password_hash, role, name, faculty_id, department, status)
         VALUES ($1, $2, $3, 'faculty', $4, $5, $6, $7);`,
        [userId, cleanEmail, hashedSecret, cleanName, fid, resolvedDeptName, cleanStatus]
      );

      await xBase.sql(
        `INSERT INTO faculty (
           user_id, faculty_id, name, designation, department_id, department_name,
           email, college_email, mobile, specialization, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
        [
          userId,
          fid,
          cleanName,
          cleanDesignation,
          deptId,
          resolvedDeptName,
          cleanEmail,
          cleanEmail,
          cleanPhone,
          cleanSubjects,
          cleanStatus,
        ]
      );
    }

    // Keep auth store synchronized so login & Forgot Password OTP work immediately
    const userObj = {
      id: userId,
      email: cleanEmail,
      password: hashedSecret,
      password_hash: hashedSecret,
      role: "faculty",
      name: cleanName,
      facultyId: fid,
      faculty_id: fid,
      department: resolvedDeptName,
      designation: cleanDesignation,
      status: cleanStatus,
    };
    campusStore.users.push(userObj);

    const newFacObj = {
      id: fid,
      faculty_id: fid,
      name: cleanName,
      designation: cleanDesignation,
      department_name: resolvedDeptName,
      department: resolvedDeptName,
      email: cleanEmail,
      college_email: cleanEmail,
      mobile: cleanPhone,
      specialization: cleanSubjects,
      status: cleanStatus,
    };
    campusStore.faculty.unshift(newFacObj);

    // Issue Email OTP so new faculty sets their own password via Forgot Password flow
    let otpDispatched = false;
    const otpSession = createResetOtpSession(cleanEmail, userId);
    if (otpSession.allowed && otpSession.otpCode) {
      try {
        await sendPasswordResetOtpEmail({
          email: cleanEmail,
          name: cleanName,
          otpCode: otpSession.otpCode,
        });
        otpDispatched = true;
      } catch (mailErr) {
        console.warn("New faculty OTP email warning:", mailErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: otpDispatched
        ? `Faculty ${cleanName} (${fid}) appointed. Password setup OTP sent to ${cleanEmail}.`
        : `Faculty ${cleanName} (${fid}) appointed. Direct them to Forgot Password with ${cleanEmail} to set their password via email OTP.`,
      otpDispatched,
      faculty: formatFacultyAdminRow(newFacObj),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanDept = String(req.body?.department ?? "").trim();
    const cleanDesignation = String(req.body?.designation ?? "").trim();
    const cleanEmail = String(req.body?.email ?? "").trim().toLowerCase();
    const cleanPhone = String(req.body?.phone ?? req.body?.mobile ?? "").trim();
    const cleanSubjects = String(req.body?.subjects ?? req.body?.specialization ?? "").trim();
    const cleanStatus = ALLOWED_FACULTY_STATUSES.includes(req.body?.status)
      ? req.body.status
      : null;

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Faculty name must be between 2 and 100 characters.",
      });
    }
    if (!cleanDept) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid department.",
      });
    }
    if (cleanDesignation.length < 2 || cleanDesignation.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid designation.",
      });
    }
    if (!cleanEmail || !EMAIL_CHECK.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }
    if (cleanPhone && !PHONE_CHECK.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number (7 to 20 characters).",
      });
    }

    if (xBase.isPostgresConnected) {
      const existingRes = await xBase.sql(
        "SELECT * FROM faculty WHERE lower(faculty_id) = lower($1) OR id::text = $1 LIMIT 1;",
        [id]
      );
      if (!existingRes?.rows?.length) {
        return res.status(404).json({
          success: false,
          message: `Faculty "${id}" not found.`,
        });
      }
      const existing = existingRes.rows[0];

      const deptRes = await xBase.sql(
        "SELECT id, name FROM departments WHERE lower(name) = lower($1) LIMIT 1;",
        [cleanDept]
      );
      if (!deptRes?.rows?.length) {
        return res.status(400).json({
          success: false,
          message: `Department "${cleanDept}" not found in database.`,
        });
      }
      const deptId = deptRes.rows[0].id;
      const resolvedDeptName = deptRes.rows[0].name;
      const finalStatus = cleanStatus || existing.status || "Active";

      await xBase.sql(
        `UPDATE faculty
         SET name = $1,
             designation = $2,
             department_id = $3,
             department_name = $4,
             email = $5,
             college_email = $6,
             mobile = $7,
             specialization = $8,
             status = $9
         WHERE id = $10;`,
        [
          cleanName,
          cleanDesignation,
          deptId,
          resolvedDeptName,
          cleanEmail,
          cleanEmail,
          cleanPhone,
          cleanSubjects,
          finalStatus,
          existing.id,
        ]
      );

      await xBase.sql(
        `UPDATE users SET name = $1, email = $2, department = $3, status = $4 WHERE lower(faculty_id) = lower($5);`,
        [cleanName, cleanEmail, resolvedDeptName, finalStatus, existing.faculty_id]
      );

      // Sync courses & department HOD display name when faculty name changes
      await xBase.sql(
        "UPDATE courses SET faculty_name = $1 WHERE lower(faculty_id) = lower($2);",
        [cleanName, existing.faculty_id]
      );
      await xBase.sql(
        "UPDATE departments SET hod_name = $1 WHERE lower(hod_faculty_id) = lower($2);",
        [cleanName, existing.faculty_id]
      );

      const uMatch = campusStore.users.find(
        (u) =>
          String(u.facultyId || u.faculty_id || "").toLowerCase() ===
          String(existing.faculty_id).toLowerCase()
      );
      if (uMatch) {
        uMatch.name = cleanName;
        uMatch.email = cleanEmail;
        uMatch.department = resolvedDeptName;
        uMatch.status = finalStatus;
      }

      const refreshed = await xBase.sql(
        "SELECT f.*, COALESCE(f.status, 'Active') AS resolved_status FROM faculty f WHERE id = $1 LIMIT 1;",
        [existing.id]
      );
      return res.json({
        success: true,
        message: `Faculty ${cleanName} (${existing.faculty_id}) updated successfully.`,
        faculty: formatFacultyAdminRow(refreshed.rows[0]),
      });
    }

    return res.status(503).json({ success: false, message: "Relational database unavailable." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Soft-Deactivate Faculty (Never permanently deletes records)
export const deleteFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    if (xBase.isPostgresConnected) {
      const existingRes = await xBase.sql(
        "SELECT id, faculty_id, name FROM faculty WHERE lower(faculty_id) = lower($1) OR id::text = $1 LIMIT 1;",
        [id]
      );
      if (!existingRes?.rows?.length) {
        return res.status(404).json({ success: false, message: `Faculty "${id}" not found.` });
      }
      const existing = existingRes.rows[0];

      await xBase.sql("UPDATE faculty SET status = 'Inactive' WHERE id = $1;", [existing.id]);
      await xBase.sql(
        "UPDATE users SET status = 'Inactive' WHERE lower(faculty_id) = lower($1) OR id = $2;",
        [existing.faculty_id, `USR_${existing.faculty_id}`]
      );

      const uMatch = campusStore.users.find(
        (u) =>
          String(u.facultyId || u.faculty_id || "").toLowerCase() ===
          String(existing.faculty_id).toLowerCase()
      );
      if (uMatch) uMatch.status = "Inactive";

      return res.json({
        success: true,
        message: `Faculty ${existing.name} (${existing.faculty_id}) deactivated.`,
        status: "Inactive",
      });
    }

    return res.status(503).json({ success: false, message: "Relational database unavailable." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 9. DEPARTMENTS CRUD OPERATIONS (Real Counts + Faculty ID HOD + In-Use Blocking)
// ==========================================
export const getAllDepartments = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({
        success: false,
        message: "Relational database unavailable.",
      });
    }

    const [deptRes, facRes] = await Promise.all([
      xBase.sql(`
        SELECT
          d.id AS db_id,
          d.code,
          d.name,
          d.hod_name,
          d.hod_faculty_id,
          hf.name AS resolved_hod_name,
          COALESCE(d.intake, 60)::int AS intake,
          COALESCE(d.labs, 0)::int AS labs,
          COALESCE(d.status, 'Active') AS status,
          (SELECT COUNT(*)::int FROM faculty f WHERE lower(f.department_name) = lower(d.name) AND COALESCE(f.status, 'Active') = 'Active') AS faculty_count,
          (SELECT COUNT(*)::int FROM students s WHERE lower(s.department_name) = lower(d.name) AND COALESCE(s.status, 'Active') = 'Active') AS students_count,
          (SELECT COUNT(*)::int FROM courses c WHERE lower(c.department_name) = lower(d.name) AND COALESCE(c.status, 'Active') <> 'Inactive') AS courses_count
        FROM departments d
        LEFT JOIN faculty hf ON d.hod_faculty_id IS NOT NULL AND lower(d.hod_faculty_id) = lower(hf.faculty_id)
        ORDER BY d.id ASC;
      `),
      xBase.sql(`
        SELECT faculty_id, name, designation, department_name, COALESCE(status, 'Active') AS status
        FROM faculty
        WHERE COALESCE(status, 'Active') = 'Active'
        ORDER BY name ASC;
      `),
    ]);

    const departments = (deptRes?.rows || []).map((d) => ({
      id: d.code || String(d.db_id),
      code: d.code,
      name: d.name,
      hod: d.resolved_hod_name || d.hod_name || "",
      hodFacultyId: d.hod_faculty_id || "",
      intake: Number(d.intake || 0),
      labs: Number(d.labs || 0),
      facultyCount: Number(d.faculty_count || 0),
      studentsCount: Number(d.students_count || 0),
      coursesCount: Number(d.courses_count || 0),
      status: d.status || "Active",
    }));

    const facultyOptions = (facRes?.rows || []).map((f) => ({
      facultyId: f.faculty_id,
      name: f.name,
      designation: f.designation,
      department: f.department_name,
    }));

    const summary = {
      totalDepartments: departments.length,
      activeDepartments: departments.filter((d) => d.status !== "Inactive").length,
      totalFaculty: departments.reduce((s, d) => s + d.facultyCount, 0),
      totalStudents: departments.reduce((s, d) => s + d.studentsCount, 0),
    };

    return res.json({
      success: true,
      count: departments.length,
      summary,
      departments,
      facultyOptions,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const addDepartment = async (req, res) => {
  try {
    const cleanCode = String(req.body?.code || req.body?.id || "")
      .trim()
      .toUpperCase();
    const cleanName = String(req.body?.name ?? "").trim();
    const hodFacultyId = String(req.body?.hodFacultyId ?? "").trim();
    const intakeNum = parseInt(req.body?.intake, 10);
    const labsNum =
      req.body?.labs !== undefined && req.body?.labs !== ""
        ? parseInt(req.body.labs, 10)
        : 0;

    if (!/^[A-Z0-9_-]{2,10}$/.test(cleanCode)) {
      return res.status(400).json({
        success: false,
        message: "Department code must be 2 to 10 uppercase alphanumeric characters.",
      });
    }
    if (cleanName.length < 3 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Department name must be between 3 and 100 characters.",
      });
    }
    if (!hodFacultyId) {
      return res.status(400).json({
        success: false,
        message: "Please select a Head of Department (HOD) from real faculty records.",
      });
    }
    if (!Number.isInteger(intakeNum) || intakeNum < 1 || intakeNum > 600) {
      return res.status(400).json({
        success: false,
        message: "Annual intake must be a whole number between 1 and 600.",
      });
    }
    if (!Number.isInteger(labsNum) || labsNum < 0 || labsNum > 100) {
      return res.status(400).json({
        success: false,
        message: "Labs count must be between 0 and 100.",
      });
    }

    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "Relational database unavailable." });
    }

    const dupRes = await xBase.sql(
      "SELECT code, name FROM departments WHERE lower(code) = lower($1) OR lower(name) = lower($2) LIMIT 1;",
      [cleanCode, cleanName]
    );
    if (dupRes?.rows?.length > 0) {
      return res.status(409).json({
        success: false,
        message: `A department with code "${cleanCode}" or name "${cleanName}" already exists.`,
      });
    }

    const facRes = await xBase.sql(
      "SELECT faculty_id, name, COALESCE(status, 'Active') AS status FROM faculty WHERE lower(faculty_id) = lower($1) LIMIT 1;",
      [hodFacultyId]
    );
    if (!facRes?.rows?.length) {
      return res.status(400).json({
        success: false,
        message: `Selected HOD faculty ID "${hodFacultyId}" does not exist.`,
      });
    }
    const hodRecord = facRes.rows[0];

    await xBase.sql(
      `INSERT INTO departments (code, name, hod_name, hod_faculty_id, intake, labs, status, established_year)
       VALUES ($1, $2, $3, $4, $5, $6, 'Active', 1998);`,
      [cleanCode, cleanName, hodRecord.name, hodRecord.faculty_id, intakeNum, labsNum]
    );

    return res.status(201).json({
      success: true,
      message: `Department ${cleanName} (${cleanCode}) added successfully.`,
      department: {
        id: cleanCode,
        code: cleanCode,
        name: cleanName,
        hod: hodRecord.name,
        hodFacultyId: hodRecord.faculty_id,
        intake: intakeNum,
        labs: labsNum,
        facultyCount: 0,
        studentsCount: 0,
        coursesCount: 0,
        status: "Active",
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const cleanName = String(req.body?.name ?? "").trim();
    const hodFacultyId = String(req.body?.hodFacultyId ?? "").trim();
    const intakeNum = parseInt(req.body?.intake, 10);
    const labsNum =
      req.body?.labs !== undefined && req.body?.labs !== ""
        ? parseInt(req.body.labs, 10)
        : 0;
    const requestedStatus = req.body?.status === "Inactive" ? "Inactive" : "Active";

    if (cleanName.length < 3 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Department name must be between 3 and 100 characters.",
      });
    }
    if (!hodFacultyId) {
      return res.status(400).json({
        success: false,
        message: "Please select a Head of Department (HOD) from real faculty records.",
      });
    }
    if (!Number.isInteger(intakeNum) || intakeNum < 1 || intakeNum > 600) {
      return res.status(400).json({
        success: false,
        message: "Annual intake must be between 1 and 600.",
      });
    }
    if (!Number.isInteger(labsNum) || labsNum < 0 || labsNum > 100) {
      return res.status(400).json({
        success: false,
        message: "Labs count must be between 0 and 100.",
      });
    }

    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "Relational database unavailable." });
    }

    const existingRes = await xBase.sql(
      "SELECT * FROM departments WHERE lower(code) = lower($1) OR id::text = $1 LIMIT 1;",
      [id]
    );
    if (!existingRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Department "${id}" not found.`,
      });
    }
    const existing = existingRes.rows[0];

    const facRes = await xBase.sql(
      "SELECT faculty_id, name FROM faculty WHERE lower(faculty_id) = lower($1) LIMIT 1;",
      [hodFacultyId]
    );
    if (!facRes?.rows?.length) {
      return res.status(400).json({
        success: false,
        message: `Selected HOD faculty ID "${hodFacultyId}" does not exist.`,
      });
    }
    const hodRecord = facRes.rows[0];

    // If trying to deactivate via edit, enforce same in-use dependency block
    if (requestedStatus === "Inactive") {
      const usage = await checkDepartmentInUse(existing.name);
      if (usage.inUse) {
        return res.status(409).json({
          success: false,
          message: usage.reason,
        });
      }
    }

    await xBase.sql(
      `UPDATE departments
       SET name = $1,
           hod_name = $2,
           hod_faculty_id = $3,
           intake = $4,
           labs = $5,
           status = $6
       WHERE id = $7;`,
      [
        cleanName,
        hodRecord.name,
        hodRecord.faculty_id,
        intakeNum,
        labsNum,
        requestedStatus,
        existing.id,
      ]
    );

    return res.json({
      success: true,
      message: `Department ${cleanName} (${existing.code}) updated successfully.`,
      department: {
        id: existing.code,
        code: existing.code,
        name: cleanName,
        hod: hodRecord.name,
        hodFacultyId: hodRecord.faculty_id,
        intake: intakeNum,
        labs: labsNum,
        status: requestedStatus,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

async function checkDepartmentInUse(departmentName) {
  const [stuRes, facRes, crsRes] = await Promise.all([
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM students WHERE lower(department_name) = lower($1) AND COALESCE(status, 'Active') = 'Active';",
      [departmentName]
    ),
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM faculty WHERE lower(department_name) = lower($1) AND COALESCE(status, 'Active') = 'Active';",
      [departmentName]
    ),
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM courses WHERE lower(department_name) = lower($1) AND COALESCE(status, 'Active') <> 'Inactive';",
      [departmentName]
    ),
  ]);

  const activeStudents = Number(stuRes?.rows?.[0]?.cnt || 0);
  const activeFaculty = Number(facRes?.rows?.[0]?.cnt || 0);
  const activeCourses = Number(crsRes?.rows?.[0]?.cnt || 0);
  const timetableSlots = listTimetableSlots({ department: departmentName }).length;

  const reasons = [];
  if (activeStudents > 0) reasons.push(`${activeStudents} active student(s)`);
  if (activeFaculty > 0) reasons.push(`${activeFaculty} active faculty member(s)`);
  if (activeCourses > 0) reasons.push(`${activeCourses} active course(s)`);
  if (timetableSlots > 0) reasons.push(`${timetableSlots} timetable slot(s)`);

  return {
    inUse: reasons.length > 0,
    reason:
      reasons.length > 0
        ? `Cannot deactivate "${departmentName}" because it is still in use by ${reasons.join(", ")}.`
        : "",
  };
}

export const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "Relational database unavailable." });
    }

    const existingRes = await xBase.sql(
      "SELECT * FROM departments WHERE lower(code) = lower($1) OR id::text = $1 LIMIT 1;",
      [id]
    );
    if (!existingRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Department "${id}" not found.`,
      });
    }
    const dept = existingRes.rows[0];

    const usage = await checkDepartmentInUse(dept.name);
    if (usage.inUse) {
      return res.status(409).json({
        success: false,
        message: usage.reason,
      });
    }

    await xBase.sql("UPDATE departments SET status = 'Inactive' WHERE id = $1;", [dept.id]);

    return res.json({
      success: true,
      message: `Department ${dept.name} (${dept.code}) deactivated.`,
      status: "Inactive",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 10. COURSES CRUD OPERATIONS (Real Depts/Faculty IDs + In-Use Blocking)
// ==========================================
export const getAllCourses = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({
        success: false,
        message: "Relational database unavailable.",
      });
    }

    const [crsRes, deptRes, facRes] = await Promise.all([
      xBase.sql(`
        SELECT
          c.id,
          c.code,
          c.name,
          c.department_name,
          c.semester,
          c.credits,
          c.faculty_id,
          COALESCE(f.name, c.faculty_name, '') AS resolved_faculty_name,
          CASE WHEN COALESCE(c.status, 'Active') = 'Inactive' THEN 'Inactive' ELSE 'Active' END AS resolved_status
        FROM courses c
        LEFT JOIN faculty f ON c.faculty_id IS NOT NULL AND lower(c.faculty_id) = lower(f.faculty_id)
        ORDER BY c.id ASC;
      `),
      xBase.sql(
        "SELECT id, code, name, COALESCE(status, 'Active') AS status FROM departments ORDER BY id ASC;"
      ),
      xBase.sql(`
        SELECT faculty_id, name, designation, department_name
        FROM faculty
        WHERE COALESCE(status, 'Active') = 'Active'
        ORDER BY name ASC;
      `),
    ]);

    const courses = (crsRes?.rows || []).map((c) => ({
      id: c.code,
      code: c.code,
      name: c.name,
      department: c.department_name || "",
      semester: Number(c.semester || 0),
      credits: Number(c.credits || 0),
      facultyId: c.faculty_id || "",
      faculty: c.resolved_faculty_name || "",
      status: c.resolved_status || "Active",
    }));

    const departments = (deptRes?.rows || []).map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      status: d.status || "Active",
    }));

    const facultyOptions = (facRes?.rows || []).map((f) => ({
      facultyId: f.faculty_id,
      name: f.name,
      designation: f.designation,
      department: f.department_name,
    }));

    const activeCourses = courses.filter((c) => c.status !== "Inactive");
    const summary = {
      totalCourses: courses.length,
      activeCourses: activeCourses.length,
      totalCredits: activeCourses.reduce((s, c) => s + Number(c.credits || 0), 0),
      departmentsCount: departments.filter((d) => d.status !== "Inactive").length,
    };

    return res.json({
      success: true,
      count: courses.length,
      summary,
      courses,
      departments,
      facultyOptions,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const addCourse = async (req, res) => {
  try {
    const cleanCode = String(req.body?.code ?? "").trim().toUpperCase();
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanDept = String(req.body?.department ?? "").trim();
    const semNum = parseInt(req.body?.semester, 10);
    const creditsNum = parseInt(req.body?.credits, 10);
    const cleanFacultyId = String(req.body?.facultyId ?? "").trim();

    if (!/^[A-Z0-9_-]{3,15}$/.test(cleanCode)) {
      return res.status(400).json({
        success: false,
        message: "Official GTU course code must be 3 to 15 alphanumeric characters.",
      });
    }
    if (cleanName.length < 3 || cleanName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Course title must be between 3 and 150 characters.",
      });
    }
    if (!cleanDept) {
      return res.status(400).json({
        success: false,
        message: "Please select a department from the database.",
      });
    }
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      return res.status(400).json({
        success: false,
        message: "Semester must be between 1 and 8.",
      });
    }
    if (!Number.isInteger(creditsNum) || creditsNum < 1 || creditsNum > 10) {
      return res.status(400).json({
        success: false,
        message: "Credits must be a whole number between 1 and 10.",
      });
    }
    if (!cleanFacultyId) {
      return res.status(400).json({
        success: false,
        message: "Please select an assigned faculty member from real faculty records.",
      });
    }

    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "Relational database unavailable." });
    }

    // Reject duplicate GTU course codes explicitly
    const dupCourse = await xBase.sql(
      "SELECT code FROM courses WHERE lower(code) = lower($1) LIMIT 1;",
      [cleanCode]
    );
    if (dupCourse?.rows?.length > 0) {
      return res.status(409).json({
        success: false,
        message: `A course with official code "${cleanCode}" already exists.`,
      });
    }

    // Verify department exists & is active
    const deptRes = await xBase.sql(
      "SELECT id, name, COALESCE(status, 'Active') AS status FROM departments WHERE lower(name) = lower($1) LIMIT 1;",
      [cleanDept]
    );
    if (!deptRes?.rows?.length) {
      return res.status(400).json({
        success: false,
        message: `Department "${cleanDept}" was not found in the database.`,
      });
    }
    if (deptRes.rows[0].status === "Inactive") {
      return res.status(400).json({
        success: false,
        message: `Department "${deptRes.rows[0].name}" is inactive.`,
      });
    }

    // Verify faculty exists by ID
    const facRes = await xBase.sql(
      "SELECT faculty_id, name FROM faculty WHERE lower(faculty_id) = lower($1) LIMIT 1;",
      [cleanFacultyId]
    );
    if (!facRes?.rows?.length) {
      return res.status(400).json({
        success: false,
        message: `Selected faculty ID "${cleanFacultyId}" does not exist.`,
      });
    }
    const facRow = facRes.rows[0];
    const shortName =
      cleanName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 6)
        .toUpperCase() || cleanCode.slice(0, 6);

    await xBase.sql(
      `INSERT INTO courses (
         code, name, short_name, department_id, department_name,
         semester, credits, faculty_id, faculty_name, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Active');`,
      [
        cleanCode,
        cleanName,
        shortName,
        deptRes.rows[0].id,
        deptRes.rows[0].name,
        semNum,
        creditsNum,
        facRow.faculty_id,
        facRow.name,
      ]
    );

    return res.status(201).json({
      success: true,
      message: `Course ${cleanName} (${cleanCode}) created successfully.`,
      course: {
        id: cleanCode,
        code: cleanCode,
        name: cleanName,
        department: deptRes.rows[0].name,
        semester: semNum,
        credits: creditsNum,
        facultyId: facRow.faculty_id,
        faculty: facRow.name,
        status: "Active",
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCourse = async (req, res) => {
  try {
    const { code } = req.params;
    const cleanName = String(req.body?.name ?? "").trim();
    const cleanDept = String(req.body?.department ?? "").trim();
    const semNum = parseInt(req.body?.semester, 10);
    const creditsNum = parseInt(req.body?.credits, 10);
    const cleanFacultyId = String(req.body?.facultyId ?? "").trim();
    const requestedStatus = req.body?.status === "Inactive" ? "Inactive" : "Active";

    if (cleanName.length < 3 || cleanName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Course title must be between 3 and 150 characters.",
      });
    }
    if (!cleanDept) {
      return res.status(400).json({
        success: false,
        message: "Please select a department from the database.",
      });
    }
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      return res.status(400).json({
        success: false,
        message: "Semester must be between 1 and 8.",
      });
    }
    if (!Number.isInteger(creditsNum) || creditsNum < 1 || creditsNum > 10) {
      return res.status(400).json({
        success: false,
        message: "Credits must be between 1 and 10.",
      });
    }
    if (!cleanFacultyId) {
      return res.status(400).json({
        success: false,
        message: "Please select an assigned faculty member by ID.",
      });
    }

    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "Relational database unavailable." });
    }

    const existingRes = await xBase.sql(
      "SELECT * FROM courses WHERE lower(code) = lower($1) LIMIT 1;",
      [code]
    );
    if (!existingRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Course "${code}" not found.`,
      });
    }
    const existing = existingRes.rows[0];

    const deptRes = await xBase.sql(
      "SELECT id, name FROM departments WHERE lower(name) = lower($1) LIMIT 1;",
      [cleanDept]
    );
    if (!deptRes?.rows?.length) {
      return res.status(400).json({
        success: false,
        message: `Department "${cleanDept}" was not found in the database.`,
      });
    }

    const facRes = await xBase.sql(
      "SELECT faculty_id, name FROM faculty WHERE lower(faculty_id) = lower($1) LIMIT 1;",
      [cleanFacultyId]
    );
    if (!facRes?.rows?.length) {
      return res.status(400).json({
        success: false,
        message: `Selected faculty ID "${cleanFacultyId}" does not exist.`,
      });
    }
    const facRow = facRes.rows[0];

    if (requestedStatus === "Inactive") {
      const usage = await checkCourseInUse(existing);
      if (usage.inUse) {
        return res.status(409).json({
          success: false,
          message: usage.reason,
        });
      }
    }

    await xBase.sql(
      `UPDATE courses
       SET name = $1,
           department_id = $2,
           department_name = $3,
           semester = $4,
           credits = $5,
           faculty_id = $6,
           faculty_name = $7,
           status = $8
       WHERE id = $9;`,
      [
        cleanName,
        deptRes.rows[0].id,
        deptRes.rows[0].name,
        semNum,
        creditsNum,
        facRow.faculty_id,
        facRow.name,
        requestedStatus,
        existing.id,
      ]
    );

    return res.json({
      success: true,
      message: `Course ${cleanName} (${existing.code}) updated successfully.`,
      course: {
        id: existing.code,
        code: existing.code,
        name: cleanName,
        department: deptRes.rows[0].name,
        semester: semNum,
        credits: creditsNum,
        facultyId: facRow.faculty_id,
        faculty: facRow.name,
        status: requestedStatus,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

async function checkCourseInUse(courseRow) {
  const code = String(courseRow.code || "").trim();
  const [enrRes, attRes, marksRes, cohortStuRes] = await Promise.all([
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM course_enrollments WHERE lower(course_code) = lower($1);",
      [code]
    ),
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM attendance_records WHERE lower(course_code) = lower($1);",
      [code]
    ),
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM faculty_evaluation_marks WHERE lower(course_code) = lower($1);",
      [code]
    ),
    xBase.sql(
      "SELECT COUNT(*)::int AS cnt FROM students WHERE lower(department_name) = lower($1) AND semester = $2 AND COALESCE(status, 'Active') = 'Active';",
      [courseRow.department_name || "", Number(courseRow.semester || 0)]
    ),
  ]);

  const enrollmentsCount =
    Number(enrRes?.rows?.[0]?.cnt || 0) + Number(cohortStuRes?.rows?.[0]?.cnt || 0);
  const attendanceCount = Number(attRes?.rows?.[0]?.cnt || 0);
  const marksCount = Number(marksRes?.rows?.[0]?.cnt || 0);
  const sqliteMaterialsCount = getCourseStudyMaterialsByCourseCode(code).length;
  const timetableCount = listTimetableSlots({
    department: courseRow.department_name,
    semester: courseRow.semester,
  }).filter(
    (slot) =>
      String(slot.code || "").toLowerCase() === code.toLowerCase() ||
      String(slot.subject || "").toLowerCase() === String(courseRow.name || "").toLowerCase()
  ).length;

  let assignmentsCount = 0;
  let mongoMaterialsCount = 0;
  if (xBase.isMongoConnected) {
    const [aCnt, mCnt] = await Promise.all([
      Assignment.countDocuments({ courseCode: code }),
      StudyMaterial.countDocuments({ courseCode: code }),
    ]);
    assignmentsCount = Number(aCnt || 0);
    mongoMaterialsCount = Number(mCnt || 0);
  }

  const totalMaterials = sqliteMaterialsCount + mongoMaterialsCount;
  const reasons = [];
  if (enrollmentsCount > 0) reasons.push(`${enrollmentsCount} enrolled student(s)`);
  if (attendanceCount > 0) reasons.push(`${attendanceCount} attendance record(s)`);
  if (marksCount > 0) reasons.push(`${marksCount} marks entry/entries`);
  if (assignmentsCount > 0) reasons.push(`${assignmentsCount} assignment(s)`);
  if (totalMaterials > 0) reasons.push(`${totalMaterials} study material(s)`);
  if (timetableCount > 0) reasons.push(`${timetableCount} timetable slot(s)`);

  return {
    inUse: reasons.length > 0,
    reason:
      reasons.length > 0
        ? `Cannot deactivate course "${code}" because it is still in use by ${reasons.join(", ")}.`
        : "",
  };
}

export const deleteCourse = async (req, res) => {
  try {
    const { code } = req.params;
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "Relational database unavailable." });
    }

    const existingRes = await xBase.sql(
      "SELECT * FROM courses WHERE lower(code) = lower($1) LIMIT 1;",
      [code]
    );
    if (!existingRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Course "${code}" not found.`,
      });
    }
    const course = existingRes.rows[0];

    const usage = await checkCourseInUse(course);
    if (usage.inUse) {
      return res.status(409).json({
        success: false,
        message: usage.reason,
      });
    }

    await xBase.sql("UPDATE courses SET status = 'Inactive' WHERE id = $1;", [course.id]);

    return res.json({
      success: true,
      message: `Course ${course.name} (${course.code}) deactivated.`,
      status: "Inactive",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// ==========================================
// 11. RESULTS & SUBJECT-MARKS ENGINE (PostgreSQL + Audit)
// ==========================================
const getAdminActor = (req) => ({
  id: String(req.user?.facultyId || req.user?.id || "ADMIN").trim(),
  name: String(req.user?.name || req.user?.email || "Administrator").trim(),
});

const parseStrictNumeric = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const str = String(value ?? "").trim();
  if (!str) return null;
  if (!/^-?\d+(\.\d+)?$/.test(str)) return null;
  const num = Number(str);
  return Number.isFinite(num) ? num : null;
};

const computeGtuGradeFromPct = (pct) => {
  if (pct >= 85) return { grade: "AA", gp: 10, remarks: "Outstanding" };
  if (pct >= 75) return { grade: "AB", gp: 9, remarks: "Excellent" };
  if (pct >= 65) return { grade: "BB", gp: 8, remarks: "Very Good" };
  if (pct >= 55) return { grade: "BC", gp: 7, remarks: "Good" };
  if (pct >= 45) return { grade: "CC", gp: 6, remarks: "Satisfactory" };
  if (pct >= 40) return { grade: "CD", gp: 5, remarks: "Pass" };
  return { grade: "FF", gp: 0, remarks: "Fail / Re-Appear" };
};

const deriveResultStatus = ({ cpi, hasFailure, hasData, isCancelled }) => {
  if (isCancelled) return "Cancelled";
  if (!hasData) return "Pending";
  if (hasFailure) return "ATKT";
  if (cpi >= 8.5) return "Distinction";
  if (cpi >= 7.0) return "First Class";
  if (cpi >= 4.0) return "Pass";
  return "ATKT";
};

const recomputeStudentResultFromSubjectMarks = async (enrollment, semesterNum, courseCreditsMap, prefetchedMarks = null) => {
  let allMarks = prefetchedMarks;
  if (!Array.isArray(allMarks)) {
    const marksRes = await xBase.sql(
      `SELECT course_code, course_name, semester, component, marks, max_marks, grade, gp, remarks, updated_at
       FROM faculty_evaluation_marks
       WHERE enrollment = $1
       ORDER BY semester ASC, course_code ASC, id ASC;`,
      [enrollment]
    );
    allMarks = marksRes?.rows || [];
  }
  if (allMarks.length === 0) {
    return { hasSubjectMarks: false };
  }

  // Group marks by semester -> course_code so each course contributes credit-weighted GP
  const bySem = new Map();
  for (const row of allMarks) {
    const sem = parseInt(row.semester, 10) || semesterNum || 5;
    const code = String(row.course_code || "").trim();
    if (!code) continue;
    if (!bySem.has(sem)) bySem.set(sem, new Map());
    const semCourses = bySem.get(sem);
    if (!semCourses.has(code)) {
      semCourses.set(code, {
        courseCode: code,
        courseName: row.course_name || code,
        credits: Number(courseCreditsMap.get(code.toLowerCase())?.credits) || 4,
        obtained: 0,
        max: 0,
        components: [],
      });
    }
    const c = semCourses.get(code);
    const obt = Number(row.marks) || 0;
    const mx = Number(row.max_marks) > 0 ? Number(row.max_marks) : 30;
    c.obtained += obt;
    c.max += mx;
    c.components.push({
      component: row.component,
      marks: obt,
      maxMarks: mx,
    });
  }

  const targetSem = semesterNum || Math.max(...Array.from(bySem.keys()));
  const targetCoursesMap = bySem.get(targetSem);
  if (!targetCoursesMap || targetCoursesMap.size === 0) {
    return { hasSubjectMarks: false };
  }

  const calculateSemMetrics = (coursesMap) => {
    let totalCredits = 0;
    let earnedCredits = 0;
    let weightedGp = 0;
    let hasFailure = false;
    const subjects = [];

    for (const c of coursesMap.values()) {
      const pct = c.max > 0 ? (c.obtained / c.max) * 100 : 0;
      const g = computeGtuGradeFromPct(pct);
      totalCredits += c.credits;
      if (g.gp > 0) {
        earnedCredits += c.credits;
      } else {
        hasFailure = true;
      }
      weightedGp += g.gp * c.credits;
      subjects.push({
        courseCode: c.courseCode,
        courseName: c.courseName,
        credits: c.credits,
        marks: Number(c.obtained.toFixed(2)),
        maxMarks: Number(c.max.toFixed(2)),
        percentage: Number(pct.toFixed(1)),
        grade: g.grade,
        gp: g.gp,
        components: c.components,
      });
    }

    const spi = totalCredits > 0 ? Number((weightedGp / totalCredits).toFixed(2)) : 0;
    return { totalCredits, earnedCredits, weightedGp, spi, hasFailure, subjects };
  };

  const targetMetrics = calculateSemMetrics(targetCoursesMap);

  let cumWeightedGp = 0;
  let cumTotalCredits = 0;
  for (const semMap of bySem.values()) {
    const m = calculateSemMetrics(semMap);
    cumWeightedGp += m.weightedGp;
    cumTotalCredits += m.totalCredits;
  }
  const cpi = cumTotalCredits > 0 ? Number((cumWeightedGp / cumTotalCredits).toFixed(2)) : targetMetrics.spi;
  const status = deriveResultStatus({
    cpi,
    hasFailure: targetMetrics.hasFailure,
    hasData: true,
    isCancelled: false,
  });

  return {
    hasSubjectMarks: true,
    semester: targetSem,
    spi: targetMetrics.spi,
    cpi,
    totalCredits: targetMetrics.totalCredits,
    earnedCredits: targetMetrics.earnedCredits,
    status,
    subjects: targetMetrics.subjects,
  };
};

export const getAllResults = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({
        success: false,
        message: "PostgreSQL database is unavailable.",
      });
    }

    const [deptRes, stuRes, coursesRes, examRes, marksRes] = await Promise.all([
      xBase.sql("SELECT id, name FROM departments WHERE COALESCE(status, 'Active') <> 'Inactive' ORDER BY name ASC;"),
      xBase.sql("SELECT id, enrollment, name, department_name, semester, spi, cpi, COALESCE(status, 'Active') AS account_status FROM students ORDER BY id ASC;"),
      xBase.sql("SELECT code, name, credits, semester, department_name FROM courses WHERE COALESCE(status, 'Active') <> 'Inactive' ORDER BY semester ASC, code ASC;"),
      xBase.sql("SELECT enrollment, semester, spi, cpi, total_credits, earned_credits, status, exam_session, reason, updated_by, updated_at, created_at FROM exam_results ORDER BY semester DESC, id DESC;"),
      xBase.sql("SELECT enrollment, course_code, course_name, semester, component, marks, max_marks, grade, gp, remarks, updated_at FROM faculty_evaluation_marks ORDER BY enrollment ASC, semester ASC, course_code ASC, id ASC;"),
    ]);

    const departments = (deptRes?.rows || []).map((d) => d.name);
    const studentsList = (stuRes?.rows || []).filter((s) => s.enrollment);
    const courseCreditsMap = new Map();
    const courseOptions = (coursesRes?.rows || []).map((c) => {
      courseCreditsMap.set(String(c.code || "").trim().toLowerCase(), {
        code: c.code,
        name: c.name,
        credits: Number(c.credits) || 4,
        semester: parseInt(c.semester, 10) || 5,
        department: c.department_name || "Information Technology",
      });
      return courseCreditsMap.get(String(c.code || "").trim().toLowerCase());
    });

    const examByEnrSem = new Map();
    for (const er of examRes?.rows || []) {
      if (!er.enrollment) continue;
      const key = `${er.enrollment}::${er.semester}`;
      if (!examByEnrSem.has(key)) {
        examByEnrSem.set(key, er);
      }
    }

    const marksByEnr = new Map();
    for (const m of marksRes?.rows || []) {
      if (!m.enrollment) continue;
      if (!marksByEnr.has(m.enrollment)) marksByEnr.set(m.enrollment, []);
      marksByEnr.get(m.enrollment).push(m);
    }

    const results = [];
    for (const s of studentsList) {
      const enr = String(s.enrollment);
      const semNum = parseInt(s.semester, 10) || 5;
      const er = examByEnrSem.get(`${enr}::${semNum}`) || null;
      const studentMarks = marksByEnr.get(enr) || [];

      if (studentMarks.length > 0) {
        const computed = await recomputeStudentResultFromSubjectMarks(
          enr,
          semNum,
          courseCreditsMap,
          studentMarks
        );
        if (computed.hasSubjectMarks) {
          const isCancelled = er?.status === "Cancelled";
          results.push({
            enrollment: enr,
            name: s.name,
            department: s.department_name || "Information Technology",
            semester: computed.semester,
            spi: computed.spi,
            cpi: computed.cpi,
            totalCredits: computed.totalCredits,
            earnedCredits: computed.earnedCredits,
            status: isCancelled ? "Cancelled" : computed.status,
            examSession: er?.exam_session || "Summer 2026",
            hasSubjectMarks: true,
            subjects: computed.subjects,
            reason: er?.reason || "",
            updatedBy: er?.updated_by || "",
            updatedAt: er?.updated_at || null,
          });
          continue;
        }
      }

      if (er) {
        const spiNum = Number(er.spi);
        const cpiNum = Number(er.cpi);
        results.push({
          enrollment: enr,
          name: s.name,
          department: s.department_name || "Information Technology",
          semester: parseInt(er.semester, 10) || semNum,
          spi: Number.isFinite(spiNum) ? Number(spiNum.toFixed(2)) : 0,
          cpi: Number.isFinite(cpiNum) ? Number(cpiNum.toFixed(2)) : 0,
          totalCredits: parseInt(er.total_credits, 10) || 0,
          earnedCredits: parseInt(er.earned_credits, 10) || 0,
          status: er.status || "Pending",
          examSession: er.exam_session || "Summer 2026",
          hasSubjectMarks: false,
          subjects: [],
          reason: er.reason || "",
          updatedBy: er.updated_by || "",
          updatedAt: er.updated_at || er.created_at || null,
        });
      }
    }

    const activeResults = results.filter((r) => r.status !== "Cancelled");
    const avgCpi =
      activeResults.length > 0
        ? Number((activeResults.reduce((acc, r) => acc + r.cpi, 0) / activeResults.length).toFixed(2))
        : null;
    const passCount = activeResults.filter((r) => r.status !== "ATKT" && r.status !== "Pending").length;
    const distinctionCount = activeResults.filter((r) => r.status === "Distinction").length;
    const atktCount = activeResults.filter((r) => r.status === "ATKT").length;
    const cancelledCount = results.filter((r) => r.status === "Cancelled").length;

    res.json({
      success: true,
      count: results.length,
      results,
      summary: {
        totalDeclared: results.length,
        activeDeclared: activeResults.length,
        passPct: activeResults.length > 0 ? Number(((passCount / activeResults.length) * 100).toFixed(1)) : null,
        avgCpi,
        distinctionCount,
        atktCount,
        cancelledCount,
      },
      departments,
      studentOptions: studentsList
        .filter((s) => s.account_status !== "Inactive")
        .map((s) => ({
          enrollment: s.enrollment,
          name: s.name,
          department: s.department_name || "Information Technology",
          semester: parseInt(s.semester, 10) || 5,
        })),
      courses: courseOptions,
      auditLogs: listAdminAuditLogs({ domain: "results", limit: 100 }),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateResult = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const enrollment = String(req.params.enrollment || req.body.enrollment || "").trim();
    const { semester, examSession, subjects, reason } = req.body;
    const actor = getAdminActor(req);

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Please select an existing student." });
    }

    // Never auto-create students here; must exist in students table
    const stuRes = await xBase.sql(
      "SELECT enrollment, name, department_name, semester, spi, cpi FROM students WHERE enrollment = $1 LIMIT 1;",
      [enrollment]
    );
    if (!stuRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Student with enrollment ${enrollment} does not exist. Register the student first.`,
      });
    }
    const student = stuRes.rows[0];
    const semNum = parseInt(semester, 10) || parseInt(student.semester, 10) || 5;
    const sessionLabel = String(examSession || "Summer 2026").trim() || "Summer 2026";
    const reasonText = String(reason || "").trim();

    if (!Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Subject marks are required. SPI, CPI, and status are calculated strictly from subject marks and credits.",
      });
    }

    // Load authoritative course catalog (credits cannot be forged)
    const coursesRes = await xBase.sql("SELECT code, name, credits, semester, department_name FROM courses;");
    const courseCreditsMap = new Map();
    for (const c of coursesRes?.rows || []) {
      courseCreditsMap.set(String(c.code || "").trim().toLowerCase(), {
        code: c.code,
        name: c.name,
        credits: Number(c.credits) || 4,
      });
    }

    const validatedSubjects = [];
    for (const item of subjects) {
      const code = String(item.courseCode || item.code || "").trim();
      const catalogCourse = courseCreditsMap.get(code.toLowerCase());
      if (!catalogCourse) {
        return res.status(400).json({
          success: false,
          message: `Course code "${code}" does not exist in the curriculum catalog.`,
        });
      }
      const marksNum = parseStrictNumeric(item.marks);
      const maxNum = parseStrictNumeric(item.maxMarks ?? 100);
      if (marksNum === null || maxNum === null || maxNum <= 0 || marksNum < 0 || marksNum > maxNum) {
        return res.status(400).json({
          success: false,
          message: `Invalid marks for ${catalogCourse.name} (${catalogCourse.code}). Must be between 0 and ${maxNum ?? 100}.`,
        });
      }
      const pct = (marksNum / maxNum) * 100;
      const gradeInfo = computeGtuGradeFromPct(pct);
      validatedSubjects.push({
        code: catalogCourse.code,
        name: catalogCourse.name,
        credits: catalogCourse.credits,
        marks: marksNum,
        maxMarks: maxNum,
        grade: gradeInfo.grade,
        gp: gradeInfo.gp,
        remarks: gradeInfo.remarks,
      });
    }

    const existingEr = await xBase.sql(
      "SELECT spi, cpi, total_credits, earned_credits, status, reason FROM exam_results WHERE enrollment = $1 AND semester = $2 LIMIT 1;",
      [enrollment, semNum]
    );
    const beforeSnapshot = existingEr?.rows?.[0] || { spi: student.spi, cpi: student.cpi, status: "Unrecorded" };

    // Persist subject marks (replacing/updating Admin Consolidated / semester evaluation entries for those subjects)
    for (const sub of validatedSubjects) {
      await xBase.sql(
        `DELETE FROM faculty_evaluation_marks
         WHERE enrollment = $1 AND lower(course_code) = lower($2) AND semester = $3;`,
        [enrollment, sub.code, semNum]
      );
      await xBase.sql(
        `INSERT INTO faculty_evaluation_marks
           (enrollment, student_name, course_code, course_name, semester, component, marks, max_marks, grade, gp, remarks)
         VALUES ($1, $2, $3, $4, $5, 'Admin Consolidated Evaluation', $6, $7, $8, $9, $10)
         ON CONFLICT (enrollment, course_code, component) DO UPDATE
         SET marks = EXCLUDED.marks,
             max_marks = EXCLUDED.max_marks,
             grade = EXCLUDED.grade,
             gp = EXCLUDED.gp,
             remarks = EXCLUDED.remarks,
             updated_at = CURRENT_TIMESTAMP;`,
        [
          enrollment,
          student.name,
          sub.code,
          sub.name,
          semNum,
          sub.marks,
          sub.maxMarks,
          sub.grade,
          sub.gp,
          sub.remarks,
        ]
      );
    }

    const computed = await recomputeStudentResultFromSubjectMarks(enrollment, semNum, courseCreditsMap);

    await xBase.sql(
      `INSERT INTO exam_results
         (enrollment, semester, spi, cpi, total_credits, earned_credits, status, exam_session, reason, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP)
       ON CONFLICT (enrollment, semester) DO UPDATE
       SET spi = EXCLUDED.spi,
           cpi = EXCLUDED.cpi,
           total_credits = EXCLUDED.total_credits,
           earned_credits = EXCLUDED.earned_credits,
           status = EXCLUDED.status,
           exam_session = EXCLUDED.exam_session,
           reason = EXCLUDED.reason,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP;`,
      [
        enrollment,
        semNum,
        computed.spi,
        computed.cpi,
        computed.totalCredits,
        computed.earnedCredits,
        computed.status,
        sessionLabel,
        reasonText,
        `${actor.name} (${actor.id})`,
      ]
    );

    await xBase.sql("UPDATE students SET spi = $1, cpi = $2 WHERE enrollment = $3;", [
      computed.spi,
      computed.cpi,
      enrollment,
    ]);

    const afterSnapshot = {
      semester: semNum,
      spi: computed.spi,
      cpi: computed.cpi,
      totalCredits: computed.totalCredits,
      earnedCredits: computed.earnedCredits,
      status: computed.status,
      reason: reasonText,
    };

    const auditEntry = recordAdminAuditLog({
      domain: "results",
      entityId: enrollment,
      action: existingEr?.rows?.length ? "CORRECT_RESULT" : "PUBLISH_RESULT",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `${existingEr?.rows?.length ? "Corrected" : "Published"} Semester ${semNum} marks for ${student.name} (${enrollment}) -> SPI ${computed.spi}, CPI ${computed.cpi}, Status: ${computed.status}${reasonText ? ` | Reason: ${reasonText}` : ""}`,
      beforeData: beforeSnapshot,
      afterData: afterSnapshot,
    });

    res.json({
      success: true,
      message: `Marks saved and grade result computed for ${student.name} (${enrollment}).`,
      result: {
        enrollment,
        name: student.name,
        department: student.department_name || "Information Technology",
        semester: semNum,
        spi: computed.spi,
        cpi: computed.cpi,
        totalCredits: computed.totalCredits,
        earnedCredits: computed.earnedCredits,
        status: computed.status,
        examSession: sessionLabel,
        hasSubjectMarks: true,
        subjects: computed.subjects,
        reason: reasonText,
        updatedBy: `${actor.name} (${actor.id})`,
        updatedAt: auditEntry.createdAt,
      },
      auditEntry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteResult = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const { enrollment } = req.params;
    const semesterNum = parseInt(req.body?.semester || req.query?.semester, 10) || null;
    const reasonText = String(req.body?.reason || req.query?.reason || "").trim();
    const actor = getAdminActor(req);

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Enrollment number is required." });
    }
    if (!reasonText) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for cancelling this exam result record.",
      });
    }

    const existingRes = await xBase.sql(
      semesterNum
        ? "SELECT * FROM exam_results WHERE enrollment = $1 AND semester = $2 LIMIT 1;"
        : "SELECT * FROM exam_results WHERE enrollment = $1 ORDER BY semester DESC LIMIT 1;",
      semesterNum ? [enrollment, semesterNum] : [enrollment]
    );

    if (!existingRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `No declared exam result record found for student ${enrollment}.`,
      });
    }

    const targetRow = existingRes.rows[0];
    if (targetRow.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: `Result record for ${enrollment} (Semester ${targetRow.semester}) is already cancelled.`,
      });
    }

    // Never permanently delete; mark as Cancelled and retain full record + audit log
    await xBase.sql(
      `UPDATE exam_results
       SET status = 'Cancelled',
           reason = $1,
           updated_by = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE enrollment = $3 AND semester = $4;`,
      [reasonText, `${actor.name} (${actor.id})`, enrollment, targetRow.semester]
    );

    const auditEntry = recordAdminAuditLog({
      domain: "results",
      entityId: enrollment,
      action: "CANCEL_RESULT",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `Cancelled Semester ${targetRow.semester} result for ${enrollment} (was ${targetRow.status}, SPI ${targetRow.spi}, CPI ${targetRow.cpi}) | Reason: ${reasonText}`,
      beforeData: {
        semester: targetRow.semester,
        spi: Number(targetRow.spi),
        cpi: Number(targetRow.cpi),
        status: targetRow.status,
      },
      afterData: {
        semester: targetRow.semester,
        spi: Number(targetRow.spi),
        cpi: Number(targetRow.cpi),
        status: "Cancelled",
        reason: reasonText,
      },
    });

    res.json({
      success: true,
      message: `Exam result for ${enrollment} (Semester ${targetRow.semester}) marked as Cancelled and logged.`,
      auditEntry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 11B. ADMIN ATTENDANCE ANALYTICS (PostgreSQL)
// ==========================================
const classifyAttendanceStatus = (pct, hasData) => {
  if (!hasData || pct === null || pct === undefined) return "No data";
  if (pct >= 75) return "Safe";
  if (pct >= 70) return "Warning";
  return "At Risk";
};

export const getAdminAttendance = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const [deptRes, attRes] = await Promise.all([
      xBase.sql("SELECT name FROM departments WHERE COALESCE(status, 'Active') <> 'Inactive' ORDER BY name ASC;"),
      xBase.sql(`
        SELECT s.id,
               s.enrollment,
               s.name,
               s.department_name,
               s.semester,
               COALESCE(s.status, 'Active') AS account_status,
               COUNT(ar.id)::int AS held_lectures,
               COUNT(ar.id) FILTER (WHERE lower(ar.status) = 'present')::int AS attended_lectures
        FROM students s
        LEFT JOIN attendance_records ar ON s.enrollment = ar.student_enrollment
        GROUP BY s.id, s.enrollment, s.name, s.department_name, s.semester, s.status
        ORDER BY s.id ASC;
      `),
    ]);

    const departments = (deptRes?.rows || []).map((d) => d.name);
    let totalAttended = 0;
    let totalHeld = 0;
    let recordedCount = 0;
    let noDataCount = 0;
    let safeCount = 0;
    let warningCount = 0;
    let atRiskCount = 0;

    const records = (attRes?.rows || [])
      .filter((r) => r.enrollment && r.account_status !== "Inactive")
      .map((r) => {
        const held = Number(r.held_lectures) || 0;
        const attended = Number(r.attended_lectures) || 0;
        const hasData = held > 0;
        // Preserve 0% exactly as 0; use null when no lectures exist
        const attendance = hasData ? Math.round((attended / held) * 100) : null;
        const status = classifyAttendanceStatus(attendance, hasData);

        if (hasData) {
          recordedCount += 1;
          totalAttended += attended;
          totalHeld += held;
          if (status === "Safe") safeCount += 1;
          else if (status === "Warning") warningCount += 1;
          else if (status === "At Risk") atRiskCount += 1;
        } else {
          noDataCount += 1;
        }

        return {
          enrollment: r.enrollment,
          name: r.name,
          department: r.department_name || "Information Technology",
          semester: parseInt(r.semester, 10) || 5,
          attendedLectures: attended,
          heldLectures: held,
          hasData,
          attendance,
          status,
        };
      });

    const campusAveragePct =
      totalHeld > 0 ? Number(((totalAttended / totalHeld) * 100).toFixed(1)) : null;

    res.json({
      success: true,
      count: records.length,
      records,
      summary: {
        totalStudents: records.length,
        recordedCount,
        noDataCount,
        safeCount,
        warningCount,
        atRiskCount,
        campusAveragePct,
      },
      departments,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 12. FEES LEDGER & REMINDERS (PostgreSQL + SQLite Audit/Cooldown)
// ==========================================
const generateServerFeeIds = () => {
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return {
    txnId: `TXN-${stamp}-${suffix}`,
    receiptNo: `REC-${stamp}-${suffix}`,
  };
};

const deriveFeeStatus = ({ totalFee, paidAmount, currentStatus }) => {
  if (currentStatus === "Cancelled") return "Cancelled";
  const due = Math.max(0, Number((totalFee - paidAmount).toFixed(2)));
  if (due === 0 && totalFee >= 0) return "Paid";
  if (paidAmount > 0) return "Partial";
  return "Pending";
};

export const getAllFees = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({
        success: false,
        message: "PostgreSQL database is unavailable.",
      });
    }

    const [deptRes, feeRes, txnRes] = await Promise.all([
      xBase.sql("SELECT name FROM departments WHERE COALESCE(status, 'Active') <> 'Inactive' ORDER BY name ASC;"),
      xBase.sql(`
        SELECT s.enrollment,
               s.name,
               s.email,
               s.department_name AS department,
               s.semester,
               s.fee_status,
               COALESCE(s.status, 'Active') AS account_status,
               fa.id AS fee_account_id,
               fa.term_fee,
               fa.paid_amount,
               fa.due_balance,
               fa.status AS fa_status,
               fa.reason AS fa_reason,
               fa.updated_by AS fa_updated_by,
               fa.updated_at AS fa_updated_at,
               fa.last_payment_date
        FROM students s
        LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
        ORDER BY s.id ASC;
      `),
      xBase.sql(`
        SELECT DISTINCT ON (enrollment) enrollment, txn_id, receipt_no, mode, status, date, amount
        FROM fee_transactions
        WHERE enrollment IS NOT NULL
        ORDER BY enrollment, id DESC;
      `),
    ]);

    const latestTxnMap = new Map();
    for (const t of txnRes?.rows || []) {
      latestTxnMap.set(String(t.enrollment), t);
    }
    const reminderLogMap = getFeeReminderLogMap();
    const departments = (deptRes?.rows || []).map((d) => d.name);

    let paidCount = 0;
    let partialCount = 0;
    let pendingCount = 0;
    let cancelledCount = 0;
    let totalBilled = 0;
    let totalCollected = 0;
    let totalDue = 0;

    const fees = (feeRes?.rows || [])
      .filter((f) => f.enrollment)
      .map((f) => {
        const enr = String(f.enrollment);
        const totalFee = f.term_fee !== null && f.term_fee !== undefined ? Number(f.term_fee) : 46200;
        const paidAmount =
          f.paid_amount !== null && f.paid_amount !== undefined
            ? Number(f.paid_amount)
            : f.fee_status === "Paid"
            ? totalFee
            : 0;
        const isCancelled = f.fa_status === "Cancelled" || f.fee_status === "Cancelled";
        const dueAmount = isCancelled
          ? 0
          : Math.max(0, Number((totalFee - paidAmount).toFixed(2)));
        const status = isCancelled
          ? "Cancelled"
          : deriveFeeStatus({ totalFee, paidAmount, currentStatus: f.fa_status });

        if (status === "Paid") paidCount += 1;
        else if (status === "Partial") partialCount += 1;
        else if (status === "Cancelled") cancelledCount += 1;
        else pendingCount += 1;

        if (!isCancelled) {
          totalBilled += totalFee;
          totalCollected += paidAmount;
          totalDue += dueAmount;
        }

        const latestTxn = latestTxnMap.get(enr);
        const reminderInfo = reminderLogMap[enr] || null;
        const activeTxn =
          latestTxn && !["cancelled", "void"].includes(String(latestTxn.status || "").toLowerCase())
            ? latestTxn
            : null;

        return {
          enrollment: enr,
          name: f.name,
          hasEmail: Boolean(f.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.email))),
          department: f.department || "Information Technology",
          semester: parseInt(f.semester, 10) || 5,
          totalFee: Number(totalFee.toFixed(2)),
          paidAmount: Number(paidAmount.toFixed(2)),
          dueAmount,
          status,
          txnId: activeTxn ? activeTxn.txn_id : null,
          receiptNo: activeTxn ? activeTxn.receipt_no : null,
          paymentMode: activeTxn ? activeTxn.mode : null,
          reason: f.fa_reason || "",
          updatedBy: f.fa_updated_by || "",
          updatedAt: f.fa_updated_at || null,
          lastReminderAt: reminderInfo?.lastReminderAt || null,
          reminderCooldownActive: Boolean(reminderInfo?.cooldownActive),
          nextReminderAllowedAt: reminderInfo?.nextAllowedAt || null,
        };
      });

    res.json({
      success: true,
      count: fees.length,
      fees,
      summary: {
        totalAccounts: fees.length,
        paidCount,
        partialCount,
        pendingCount,
        cancelledCount,
        totalBilled: Number(totalBilled.toFixed(2)),
        totalCollected: Number(totalCollected.toFixed(2)),
        totalDue: Number(totalDue.toFixed(2)),
      },
      departments,
      studentOptions: (feeRes?.rows || [])
        .filter((f) => f.enrollment && f.account_status !== "Inactive")
        .map((f) => ({
          enrollment: f.enrollment,
          name: f.name,
          department: f.department || "Information Technology",
          semester: parseInt(f.semester, 10) || 5,
        })),
      auditLogs: listAdminAuditLogs({ domain: "fees", limit: 100 }),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFee = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const enrollment = String(req.params.enrollment || req.body.enrollment || "").trim();
    const { totalFee, paidAmount, paymentMode, term, reason } = req.body;
    const actor = getAdminActor(req);

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Please select an existing student." });
    }

    const stuRes = await xBase.sql(
      "SELECT enrollment, name, department_name, semester, fee_status FROM students WHERE enrollment = $1 LIMIT 1;",
      [enrollment]
    );
    if (!stuRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Student with enrollment ${enrollment} does not exist. Select a registered student.`,
      });
    }
    const student = stuRes.rows[0];

    const parsedTotal = parseStrictNumeric(totalFee);
    const parsedPaid = parseStrictNumeric(paidAmount);

    if (parsedTotal === null || parsedTotal < 0) {
      return res.status(400).json({
        success: false,
        message: "Total fee must be a valid non-negative number.",
      });
    }
    if (parsedPaid === null || parsedPaid < 0 || parsedPaid > parsedTotal) {
      return res.status(400).json({
        success: false,
        message: `Paid amount must be a number between 0 and ${parsedTotal}.`,
      });
    }

    // Server calculates dueAmount and status strictly (ignoring any client due/status/txnId/receiptNo)
    const numericTotal = Number(parsedTotal.toFixed(2));
    const numericPaid = Number(parsedPaid.toFixed(2));
    const numericDue = Number(Math.max(0, numericTotal - numericPaid).toFixed(2));
    const finalStatus = deriveFeeStatus({ totalFee: numericTotal, paidAmount: numericPaid, currentStatus: null });
    const reasonText = String(reason || "").trim();
    const modeLabel = String(paymentMode || "Admin Ledger Update").trim() || "Admin Ledger Update";
    const termLabel = String(term || `Semester ${student.semester || 5}`).trim();

    const prevRes = await xBase.sql(
      "SELECT id, term_fee, paid_amount, due_balance, status, reason FROM fee_accounts WHERE enrollment = $1 LIMIT 1;",
      [enrollment]
    );
    const prevRow = prevRes?.rows?.[0] || null;
    const beforeSnapshot = prevRow
      ? {
          totalFee: Number(prevRow.term_fee),
          paidAmount: Number(prevRow.paid_amount),
          dueAmount: Number(prevRow.due_balance),
          status: prevRow.status,
        }
      : { totalFee: null, paidAmount: 0, dueAmount: null, status: student.fee_status || "Pending" };

    // Upsert fee_accounts first to guarantee fee_account_id exists
    const accUpsert = await xBase.sql(
      `INSERT INTO fee_accounts (enrollment, term_fee, paid_amount, due_balance, status, reason, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
       ON CONFLICT (enrollment) DO UPDATE
       SET term_fee = EXCLUDED.term_fee,
           paid_amount = EXCLUDED.paid_amount,
           due_balance = EXCLUDED.due_balance,
           status = EXCLUDED.status,
           reason = EXCLUDED.reason,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP
       RETURNING id;`,
      [
        enrollment,
        numericTotal,
        numericPaid,
        numericDue,
        finalStatus,
        reasonText,
        `${actor.name} (${actor.id})`,
      ]
    );
    const feeAccountId = accUpsert?.rows?.[0]?.id || prevRow?.id || null;

    let generatedTxn = null;
    const deltaPaid = prevRow ? numericPaid - Number(prevRow.paid_amount || 0) : numericPaid;
    if (numericPaid > 0 && (!prevRow || deltaPaid !== 0 || prevRow.status === "Cancelled")) {
      generatedTxn = generateServerFeeIds();
      const recordedAmount = deltaPaid > 0 ? deltaPaid : numericPaid;
      await xBase.sql(
        `INSERT INTO fee_transactions (fee_account_id, enrollment, txn_id, amount, date, mode, receipt_no, status, term)
         VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6, 'Success', $7);`,
        [
          feeAccountId,
          enrollment,
          generatedTxn.txnId,
          recordedAmount.toFixed(2),
          modeLabel,
          generatedTxn.receiptNo,
          termLabel,
        ]
      );

      // Re-assert authoritative server balance in case database trigger modified fee_accounts
      await xBase.sql(
        `UPDATE fee_accounts
         SET term_fee = $1,
             paid_amount = $2,
             due_balance = $3,
             status = $4,
             last_payment_date = CURRENT_DATE,
             reason = $5,
             updated_by = $6,
             updated_at = CURRENT_TIMESTAMP
         WHERE enrollment = $7;`,
        [
          numericTotal,
          numericPaid,
          numericDue,
          finalStatus,
          reasonText,
          `${actor.name} (${actor.id})`,
          enrollment,
        ]
      );
    }

    await xBase.sql("UPDATE students SET fee_status = $1 WHERE enrollment = $2;", [
      finalStatus,
      enrollment,
    ]);

    const auditEntry = recordAdminAuditLog({
      domain: "fees",
      entityId: enrollment,
      action: prevRow ? "CORRECT_FEE" : "UPDATE_FEE",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `${prevRow ? "Updated/Corrected" : "Created"} fee account for ${student.name} (${enrollment}): Total ₹${numericTotal.toLocaleString("en-IN")}, Paid ₹${numericPaid.toLocaleString("en-IN")}, Due ₹${numericDue.toLocaleString("en-IN")} (${finalStatus})${generatedTxn ? ` | Receipt ${generatedTxn.receiptNo}` : ""}${reasonText ? ` | Reason: ${reasonText}` : ""}`,
      beforeData: beforeSnapshot,
      afterData: {
        totalFee: numericTotal,
        paidAmount: numericPaid,
        dueAmount: numericDue,
        status: finalStatus,
        receiptNo: generatedTxn?.receiptNo || null,
        reason: reasonText,
      },
    });

    res.json({
      success: true,
      message: `Fee ledger saved for ${student.name} (${enrollment}).`,
      fee: {
        enrollment,
        name: student.name,
        department: student.department_name || "Information Technology",
        semester: parseInt(student.semester, 10) || 5,
        totalFee: numericTotal,
        paidAmount: numericPaid,
        dueAmount: numericDue,
        status: finalStatus,
        txnId: generatedTxn?.txnId || null,
        receiptNo: generatedTxn?.receiptNo || null,
        reason: reasonText,
        updatedBy: `${actor.name} (${actor.id})`,
        updatedAt: auditEntry.createdAt,
      },
      auditEntry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const cancelFeeRecord = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const { enrollment } = req.params;
    const reasonText = String(req.body?.reason || "").trim();
    const actor = getAdminActor(req);

    if (!enrollment) {
      return res.status(400).json({ success: false, message: "Enrollment number is required." });
    }
    if (!reasonText) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for cancelling this fee record.",
      });
    }

    const accRes = await xBase.sql(
      `SELECT fa.*, s.name, s.fee_status AS stu_fee_status
       FROM students s
       LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
       WHERE s.enrollment = $1
       LIMIT 1;`,
      [enrollment]
    );
    if (!accRes?.rows?.length) {
      return res.status(404).json({ success: false, message: `Student ${enrollment} not found.` });
    }
    const row = accRes.rows[0];
    if (row.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: `Fee record for ${enrollment} is already marked as Cancelled.`,
      });
    }

    const beforeSnapshot = {
      totalFee: Number(row.term_fee ?? 46200),
      paidAmount: Number(row.paid_amount ?? 0),
      dueAmount: Number(row.due_balance ?? 0),
      status: row.status || row.stu_fee_status || "Pending",
    };

    // Never permanently delete fee accounts or transactions; mark Cancelled and retain trail
    await xBase.sql(
      `INSERT INTO fee_accounts (enrollment, term_fee, paid_amount, due_balance, status, reason, updated_by, updated_at)
       VALUES ($1, $2, $3, 0, 'Cancelled', $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (enrollment) DO UPDATE
       SET due_balance = 0,
           status = 'Cancelled',
           reason = EXCLUDED.reason,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP;`,
      [
        enrollment,
        beforeSnapshot.totalFee,
        beforeSnapshot.paidAmount,
        reasonText,
        `${actor.name} (${actor.id})`,
      ]
    );
    await xBase.sql(
      "UPDATE fee_transactions SET status = 'Cancelled' WHERE enrollment = $1;",
      [enrollment]
    );
    await xBase.sql(
      "UPDATE students SET fee_status = 'Cancelled' WHERE enrollment = $1;",
      [enrollment]
    );

    const auditEntry = recordAdminAuditLog({
      domain: "fees",
      entityId: enrollment,
      action: "CANCEL_FEE",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `Cancelled fee record for ${row.name} (${enrollment}) (was ${beforeSnapshot.status}, Paid ₹${beforeSnapshot.paidAmount.toLocaleString("en-IN")}) | Reason: ${reasonText}`,
      beforeData: beforeSnapshot,
      afterData: {
        ...beforeSnapshot,
        dueAmount: 0,
        status: "Cancelled",
        reason: reasonText,
      },
    });

    res.json({
      success: true,
      message: `Fee record for ${row.name} (${enrollment}) marked as Cancelled and logged.`,
      auditEntry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const sendFeeReminder = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const systemSettings = getAdminSystemSettings();
    if (!systemSettings.feeReminderEmailsEnabled) {
      return res.status(403).json({
        success: false,
        message: "Fee reminder email dispatch is currently disabled in Admin Settings.",
      });
    }

    // Ignore any email/amounts passed from browser; use only student enrollment/ID
    const enrollment = String(req.body?.enrollment || req.body?.studentId || "").trim();
    const actor = getAdminActor(req);

    if (!enrollment) {
      return res.status(400).json({
        success: false,
        message: "Student enrollment ID is required.",
      });
    }

    const stuRes = await xBase.sql(
      `SELECT s.enrollment, s.name, s.email, s.department_name, s.semester, s.fee_status,
              COALESCE(fa.term_fee, 46200) AS term_fee,
              COALESCE(fa.paid_amount, CASE WHEN s.fee_status = 'Paid' THEN 46200 ELSE 0 END) AS paid_amount,
              COALESCE(fa.status, s.fee_status, 'Pending') AS fa_status
       FROM students s
       LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
       WHERE s.enrollment = $1
       LIMIT 1;`,
      [enrollment]
    );

    if (!stuRes?.rows?.length) {
      return res.status(404).json({
        success: false,
        message: `Student ${enrollment} not found.`,
      });
    }

    const stu = stuRes.rows[0];
    const totalNum = Number(stu.term_fee) || 0;
    const paidNum = Number(stu.paid_amount) || 0;
    const dueNum = Math.max(0, Number((totalNum - paidNum).toFixed(2)));
    const status = stu.fa_status === "Cancelled" ? "Cancelled" : deriveFeeStatus({ totalFee: totalNum, paidAmount: paidNum, currentStatus: stu.fa_status });

    if (status === "Cancelled" || dueNum <= 0) {
      return res.status(400).json({
        success: false,
        message: `No pending fee balance due for ${stu.name} (${enrollment}).`,
      });
    }

    const recipientEmail = String(stu.email || "").trim();
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({
        success: false,
        message: `No valid email address is registered for ${stu.name} (${enrollment}).`,
      });
    }

    // Enforce 24-hour duplicate reminder prevention
    const cooldown = checkFeeReminderCooldown(enrollment);
    if (!cooldown.allowed) {
      return res.status(429).json({
        success: false,
        code: "REMINDER_COOLDOWN",
        message: `A fee reminder was already sent to ${stu.name} within the last 24 hours. Please wait ~${cooldown.retryAfterHours} hour(s) before resending.`,
        lastReminderAt: cooldown.lastSentAt,
        retryAfterSeconds: cooldown.retryAfterSeconds,
      });
    }

    const formatInr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
    const emailResult = await sendFeeReminderEmail({
      name: stu.name,
      enrollment: stu.enrollment,
      department: stu.department_name || "Information Technology",
      semester: stu.semester || 5,
      total: formatInr(totalNum),
      paid: formatInr(paidNum),
      due: formatInr(dueNum),
      targetEmail: recipientEmail,
    });

    if (!emailResult.success) {
      return res.status(502).json({
        success: false,
        message: `Email delivery failed: ${emailResult.message || emailResult.error || "SMTP error"}`,
      });
    }

    const sentAtIso = recordFeeReminderSent({
      enrollment: stu.enrollment,
      recipientEmail,
      dueAmount: dueNum,
      sentBy: `${actor.name} (${actor.id})`,
    });

    recordAdminAuditLog({
      domain: "fees",
      entityId: stu.enrollment,
      action: "SEND_FEE_REMINDER",
      changedById: actor.id,
      changedByName: actor.name,
      summary: `Sent fee reminder email to ${recipientEmail} for ${stu.name} (${stu.enrollment}), due ${formatInr(dueNum)}`,
      afterData: {
        recipientEmail,
        dueAmount: dueNum,
        sentAt: sentAtIso,
      },
    });

    return res.json({
      success: true,
      message: `Fee reminder confirmed sent to ${emailResult.deliveredTo} for ${stu.name} (${stu.enrollment}).`,
      delivery: emailResult,
      lastReminderAt: sentAtIso,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 13. LIBRARY BOOKS & CIRCULATION (SQLite Master + PG Mirror)
// ==========================================
export const getAllBooks = async (req, res) => {
  try {
    const overview = getAdminLibraryOverview();

    let departments = [];
    let studentOptions = [];
    if (xBase.isPostgresConnected) {
      const [deptRes, stuRes] = await Promise.all([
        xBase.sql("SELECT name FROM departments WHERE COALESCE(status, 'Active') <> 'Inactive' ORDER BY name ASC;"),
        xBase.sql("SELECT enrollment, name, department_name, semester FROM students WHERE COALESCE(status, 'Active') <> 'Inactive' ORDER BY id ASC;"),
      ]);
      departments = (deptRes?.rows || []).map((d) => d.name);
      studentOptions = (stuRes?.rows || []).map((s) => ({
        enrollment: s.enrollment,
        name: s.name,
        department: s.department_name || "",
        semester: parseInt(s.semester, 10) || 5,
      }));
    }

    res.json({
      success: true,
      count: overview.books.length,
      books: overview.books,
      issuedRecords: overview.issuedRecords,
      summary: overview.summary,
      departments,
      studentOptions,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addBook = async (req, res) => {
  try {
    const { isbn, title, author, department, total, shelf } = req.body;
    const result = createAdminLibraryBook({
      isbn,
      title,
      author,
      department,
      total,
      shelf,
    });

    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    const newBook = result.book;
    if (xBase.isPostgresConnected) {
      await xBase
        .sql(
          `INSERT INTO library_books (id, isbn, title, author, department, available, total, shelf, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Active')
           ON CONFLICT (id) DO UPDATE
           SET isbn = EXCLUDED.isbn, title = EXCLUDED.title, author = EXCLUDED.author,
               department = EXCLUDED.department, available = EXCLUDED.available,
               total = EXCLUDED.total, shelf = EXCLUDED.shelf, status = 'Active';`,
          [newBook.id, newBook.isbn, newBook.title, newBook.author, newBook.department, newBook.available, newBook.total, newBook.shelf]
        )
        .catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: `Book "${newBook.title}" (${newBook.id}) added to catalog.`,
      book: newBook,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateBook = async (req, res) => {
  try {
    const { id } = req.params;
    const { isbn, title, author, department, total, shelf, isArchived } = req.body;
    const result = updateAdminLibraryBook({
      id,
      isbn,
      title,
      author,
      department,
      total,
      shelf,
      isArchived,
    });

    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    const updated = result.book;
    if (xBase.isPostgresConnected) {
      await xBase
        .sql(
          `UPDATE library_books
           SET title = $1, author = $2, department = $3, isbn = $4,
               available = $5, total = $6, shelf = $7,
               status = $8, archived_at = CASE WHEN $8 = 'Archived' THEN CURRENT_TIMESTAMP ELSE NULL END
           WHERE id = $9;`,
          [
            updated.title,
            updated.author,
            updated.department,
            updated.isbn,
            updated.available,
            updated.total,
            updated.shelf,
            updated.isArchived ? "Archived" : "Active",
            updated.id,
          ]
        )
        .catch(() => {});
    }

    res.json({
      success: true,
      message: `Book "${updated.title}" (${updated.id}) updated successfully.`,
      book: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteBook = async (req, res) => {
  try {
    const { id } = req.params;
    const result = archiveAdminLibraryBook(id);
    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    if (xBase.isPostgresConnected) {
      await xBase
        .sql(
          "UPDATE library_books SET status = 'Archived', archived_at = CURRENT_TIMESTAMP WHERE id = $1;",
          [id]
        )
        .catch(() => {});
    }

    res.json({
      success: true,
      message: `Book "${result.book.title}" (${id}) archived cleanly.`,
      book: result.book,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const issueLibraryBook = async (req, res) => {
  try {
    const { bookId, enrollment, dueDate } = req.body;
    const cleanEnr = String(enrollment || "").trim();

    let studentName = "";
    if (xBase.isPostgresConnected) {
      const stuRes = await xBase.sql(
        "SELECT name, COALESCE(status, 'Active') AS status FROM students WHERE enrollment = $1 LIMIT 1;",
        [cleanEnr]
      );
      if (!stuRes?.rows?.length) {
        return res.status(404).json({
          success: false,
          message: `Student with enrollment ${cleanEnr} not found.`,
        });
      }
      if (stuRes.rows[0].status === "Inactive") {
        return res.status(400).json({
          success: false,
          message: "Cannot issue books to an inactive student account.",
        });
      }
      studentName = stuRes.rows[0].name;
    }

    const result = issueBookToStudentInSqlite({
      bookId,
      enrollment: cleanEnr,
      studentName,
      dueDateIso: dueDate,
    });

    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    if (xBase.isPostgresConnected) {
      await xBase
        .sql("UPDATE library_books SET available = $1 WHERE id = $2;", [
          result.available,
          String(bookId).trim(),
        ])
        .catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: `Book "${result.issuedRecord.bookTitle}" issued to ${studentName || cleanEnr} (${cleanEnr}).`,
      issuedRecord: result.issuedRecord,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const returnLibraryBook = async (req, res) => {
  try {
    const { issueId } = req.params;
    const result = returnBookFromStudentInSqlite(issueId);
    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    if (xBase.isPostgresConnected) {
      await xBase
        .sql("UPDATE library_books SET available = $1 WHERE id = $2;", [
          result.available,
          result.bookId,
        ])
        .catch(() => {});
    }

    res.json({
      success: true,
      message: `Book returned on ${result.returnDate}. Fine assessed: ${result.fine}.`,
      returnDetails: result,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 14. PLACEMENT DRIVES CRUD (PostgreSQL + Archive + Real Metrics)
// ==========================================
const parseLpaNumeric = (pkgVal) => {
  if (typeof pkgVal === "number") return Number.isFinite(pkgVal) ? pkgVal : null;
  const cleaned = String(pkgVal ?? "")
    .replace(/lpa/gi, "")
    .trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : null;
};

const formatDateToIso = (rawDate) => {
  const s = String(rawDate || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return "";
};

const formatIsoToDisplay = (isoStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoStr || ""))) return String(isoStr || "");
  const d = new Date(`${isoStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const getAllPlacements = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const pgRes = await xBase.sql(
      "SELECT id, company, role, package, package_lpa, eligible, drive_date, status, registered, COALESCE(is_archived, FALSE) AS is_archived, archived_at FROM placement_drives ORDER BY COALESCE(is_archived, FALSE) ASC, id DESC;"
    );

    const placements = (pgRes?.rows || []).map((p) => {
      const lpaNum =
        p.package_lpa !== null && p.package_lpa !== undefined
          ? Number(p.package_lpa)
          : parseLpaNumeric(p.package) || 0;
      const isoDate = formatDateToIso(p.drive_date);
      return {
        id: p.id,
        company: p.company,
        role: p.role,
        packageLpa: Number(lpaNum.toFixed(2)),
        package: `${Number(lpaNum.toFixed(2))} LPA`,
        eligible: p.eligible || "",
        driveDate: isoDate,
        date: isoDate ? formatIsoToDisplay(isoDate) : String(p.drive_date || ""),
        status: p.is_archived ? "Archived" : p.status || "Open",
        registered: Number(p.registered) || 0,
        isArchived: Boolean(p.is_archived),
      };
    });

    const active = placements.filter((p) => !p.isArchived);
    const totalRegistrations = active.reduce((acc, p) => acc + p.registered, 0);
    const lpaValues = active.map((p) => p.packageLpa).filter((v) => v > 0);
    const highestPackageLpa = lpaValues.length > 0 ? Number(Math.max(...lpaValues).toFixed(2)) : null;
    const averagePackageLpa =
      lpaValues.length > 0
        ? Number((lpaValues.reduce((a, b) => a + b, 0) / lpaValues.length).toFixed(2))
        : null;

    res.json({
      success: true,
      count: placements.length,
      placements,
      summary: {
        activeCompanies: active.length,
        archivedCount: placements.length - active.length,
        openDrives: active.filter((p) => p.status === "Open").length,
        totalRegistrations,
        highestPackageLpa,
        averagePackageLpa,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addPlacement = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const { company, role, packageLpa, package: pkgRaw, eligible, driveDate, date, status, registered } = req.body;
    const cleanCompany = String(company || "").trim();
    const cleanRole = String(role || "").trim();
    const cleanEligible = String(eligible || "").trim();
    const isoDate = formatDateToIso(driveDate || date);
    const lpaNum = parseLpaNumeric(packageLpa ?? pkgRaw);
    const regNum = parseInt(registered ?? 0, 10);
    const validStatus = ["Open", "Upcoming", "Closed"].includes(status) ? status : "Upcoming";

    if (!cleanCompany || !cleanRole) {
      return res.status(400).json({ success: false, message: "Company name and job role are required." });
    }
    if (lpaNum === null || lpaNum <= 0) {
      return res.status(400).json({ success: false, message: "Package (LPA) must be a valid positive number." });
    }
    if (!isoDate) {
      return res.status(400).json({ success: false, message: "Please select a valid drive date." });
    }
    if (!Number.isFinite(regNum) || regNum < 0) {
      return res.status(400).json({ success: false, message: "Registered student count must be 0 or higher." });
    }

    const pkgLabel = `${lpaNum} LPA`;
    const pgRes = await xBase.sql(
      `INSERT INTO placement_drives (company, role, package, package_lpa, eligible, drive_date, status, registered, is_archived)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)
       RETURNING id;`,
      [cleanCompany, cleanRole, pkgLabel, lpaNum, cleanEligible || "All Branches", isoDate, validStatus, regNum]
    );

    res.status(201).json({
      success: true,
      message: `Placement drive for ${cleanCompany} published.`,
      placement: {
        id: pgRes.rows[0].id,
        company: cleanCompany,
        role: cleanRole,
        packageLpa: lpaNum,
        package: pkgLabel,
        eligible: cleanEligible || "All Branches",
        driveDate: isoDate,
        date: formatIsoToDisplay(isoDate),
        status: validStatus,
        registered: regNum,
        isArchived: false,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePlacement = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const { id } = req.params;
    const { company, role, packageLpa, package: pkgRaw, eligible, driveDate, date, status, registered, isArchived } = req.body;

    const existingRes = await xBase.sql("SELECT * FROM placement_drives WHERE id::text = $1 LIMIT 1;", [id]);
    if (!existingRes?.rows?.length) {
      return res.status(404).json({ success: false, message: `Placement drive ${id} not found.` });
    }
    const existing = existingRes.rows[0];

    const cleanCompany = company !== undefined ? String(company).trim() : existing.company;
    const cleanRole = role !== undefined ? String(role).trim() : existing.role;
    const cleanEligible = eligible !== undefined ? String(eligible).trim() : existing.eligible;
    const isoDate = (driveDate || date) !== undefined ? formatDateToIso(driveDate || date) : formatDateToIso(existing.drive_date);
    const lpaNum =
      packageLpa !== undefined || pkgRaw !== undefined
        ? parseLpaNumeric(packageLpa ?? pkgRaw)
        : existing.package_lpa !== null && existing.package_lpa !== undefined
        ? Number(existing.package_lpa)
        : parseLpaNumeric(existing.package);
    const regNum = registered !== undefined ? parseInt(registered, 10) : Number(existing.registered) || 0;
    const archiveFlag = isArchived !== undefined ? Boolean(isArchived) : Boolean(existing.is_archived);
    const validStatus =
      archiveFlag
        ? "Archived"
        : ["Open", "Upcoming", "Closed"].includes(status)
        ? status
        : existing.status === "Archived"
        ? "Open"
        : existing.status;

    if (!cleanCompany || !cleanRole) {
      return res.status(400).json({ success: false, message: "Company name and job role are required." });
    }
    if (lpaNum === null || lpaNum <= 0) {
      return res.status(400).json({ success: false, message: "Package (LPA) must be a valid positive number." });
    }
    if (!isoDate) {
      return res.status(400).json({ success: false, message: "Please select a valid drive date." });
    }
    if (!Number.isFinite(regNum) || regNum < 0) {
      return res.status(400).json({ success: false, message: "Registered count cannot be negative." });
    }

    const pkgLabel = `${lpaNum} LPA`;
    await xBase.sql(
      `UPDATE placement_drives
       SET company = $1,
           role = $2,
           package = $3,
           package_lpa = $4,
           eligible = $5,
           drive_date = $6,
           status = $7,
           registered = $8,
           is_archived = $9,
           archived_at = CASE WHEN $9 = TRUE THEN COALESCE(archived_at, CURRENT_TIMESTAMP) ELSE NULL END
       WHERE id::text = $10;`,
      [cleanCompany, cleanRole, pkgLabel, lpaNum, cleanEligible, isoDate, validStatus, regNum, archiveFlag, id]
    );

    res.json({
      success: true,
      message: `Placement drive for ${cleanCompany} updated successfully.`,
      placement: {
        id: existing.id,
        company: cleanCompany,
        role: cleanRole,
        packageLpa: lpaNum,
        package: pkgLabel,
        eligible: cleanEligible,
        driveDate: isoDate,
        date: formatIsoToDisplay(isoDate),
        status: validStatus,
        registered: regNum,
        isArchived: archiveFlag,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePlacement = async (req, res) => {
  try {
    if (!xBase.isPostgresConnected) {
      return res.status(503).json({ success: false, message: "PostgreSQL database is unavailable." });
    }

    const { id } = req.params;
    const existingRes = await xBase.sql(
      "SELECT id, company, COALESCE(is_archived, FALSE) AS is_archived FROM placement_drives WHERE id::text = $1 LIMIT 1;",
      [id]
    );
    if (!existingRes?.rows?.length) {
      return res.status(404).json({ success: false, message: `Placement drive ${id} not found.` });
    }
    if (existingRes.rows[0].is_archived) {
      return res.status(400).json({ success: false, message: "Placement drive is already archived." });
    }

    await xBase.sql(
      "UPDATE placement_drives SET is_archived = TRUE, status = 'Archived', archived_at = CURRENT_TIMESTAMP WHERE id::text = $1;",
      [id]
    );

    res.json({
      success: true,
      message: `Placement drive for ${existingRes.rows[0].company} archived cleanly.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 13. TIMETABLE MANAGEMENT WITH CLASH CHECKS
// ==========================================
async function resolveFacultyIdentityForSlot(facultyInput, facultyIdInput) {
  let faculty = facultyInput ? String(facultyInput).trim() : "";
  let facultyId = facultyIdInput ? String(facultyIdInput).trim() : "";
  if (xBase.isPostgresConnected && (faculty || facultyId)) {
    try {
      const res = await xBase.sql(
        `SELECT faculty_id, name FROM faculty
         WHERE ($1 <> '' AND lower(faculty_id) = lower($1))
            OR ($2 <> '' AND lower(name) = lower($2))
         LIMIT 1;`,
        [facultyId, faculty]
      );
      if (res?.rows?.length > 0) {
        facultyId = res.rows[0].faculty_id;
        faculty = res.rows[0].name;
      }
    } catch {
      // keep provided names
    }
  }
  return { faculty, facultyId };
}

export const getAdminTimetable = async (req, res) => {
  try {
    const { department, semester, weekday, faculty } = req.query;
    const schedule = listTimetableSlots({ department, semester, weekday, faculty });
    res.json({ success: true, count: schedule.length, schedule });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createAdminTimetableSlot = async (req, res) => {
  try {
    const { faculty, facultyId } = await resolveFacultyIdentityForSlot(
      req.body?.faculty,
      req.body?.facultyId || req.body?.faculty_id
    );
    const result = createTimetableSlotWithClashCheck({
      ...req.body,
      faculty,
      facultyId,
    });
    if (!result.ok) {
      return res.status(result.status).json({
        success: false,
        clashType: result.clashType || null,
        message: result.message,
      });
    }
    return res.status(201).json({
      success: true,
      message: "Timetable slot created successfully.",
      slot: result.slot,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminTimetableSlot = async (req, res) => {
  try {
    const { id } = req.params;
    const resolved = await resolveFacultyIdentityForSlot(
      req.body?.faculty,
      req.body?.facultyId || req.body?.faculty_id
    );
    const payload = { ...req.body };
    if (resolved.faculty) payload.faculty = resolved.faculty;
    if (resolved.facultyId) payload.facultyId = resolved.facultyId;

    const result = updateTimetableSlotWithClashCheck(id, payload);
    if (!result.ok) {
      return res.status(result.status).json({
        success: false,
        clashType: result.clashType || null,
        message: result.message,
      });
    }
    return res.json({
      success: true,
      message: "Timetable slot updated successfully.",
      slot: result.slot,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAdminTimetableSlot = async (req, res) => {
  try {
    const { id } = req.params;
    const removed = deleteTimetableSlotById(id);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Timetable slot not found." });
    }
    return res.json({
      success: true,
      message: "Timetable slot deleted successfully.",
      slot: removed,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 16. INQUIRIES INBOX CRUD (Admin-Only, MongoDB)
// ==========================================
function formatInquiryRow(doc) {
  return {
    id: doc.inquiryId || String(doc._id),
    inquiryId: doc.inquiryId || String(doc._id),
    name: doc.name || "",
    email: doc.email || "",
    phone: doc.phone || "Not provided",
    subject: doc.subject || doc.programOfInterest || "General Enquiry",
    message: doc.message || "",
    receivedAt: doc.createdAt || doc.receivedAt || new Date().toISOString(),
    status:
      doc.status === "Closed" || doc.status === "Contacted"
        ? "Responded"
        : "Unread",
  };
}

export const getAllInquiries = async (req, res) => {
  try {
    let inquiries = [];

    if (xBase.isMongoConnected) {
      const dbInqs = await Inquiry.find().sort({ createdAt: -1 }).lean();
      inquiries = (dbInqs || []).map(formatInquiryRow);
    } else {
      inquiries = (campusStore.getInquiries() || []).map(formatInquiryRow);
    }

    const summary = {
      total: inquiries.length,
      unread: inquiries.filter((i) => i.status === "Unread").length,
      responded: inquiries.filter((i) => i.status === "Responded").length,
    };

    res.json({
      success: true,
      count: inquiries.length,
      summary,
      inquiries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateInquiryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const requestedStatus = String(req.body?.status || "").trim();
    if (requestedStatus !== "Unread" && requestedStatus !== "Responded") {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "Unread" or "Responded".',
      });
    }

    const mongoStatus = requestedStatus === "Responded" ? "Contacted" : "New";
    let updatedDoc = null;

    if (xBase.isMongoConnected) {
      const queryFilter = /^[0-9a-fA-F]{24}$/.test(id)
        ? { $or: [{ inquiryId: id }, { _id: id }] }
        : { inquiryId: id };

      updatedDoc = await Inquiry.findOneAndUpdate(
        queryFilter,
        { $set: { status: mongoStatus } },
        { new: true }
      ).lean();

      if (!updatedDoc) {
        return res.status(404).json({
          success: false,
          message: `Inquiry "${id}" not found.`,
        });
      }

      return res.json({
        success: true,
        message: `Inquiry ${id} marked as ${requestedStatus}.`,
        inquiry: formatInquiryRow(updatedDoc),
      });
    }

    const idx = campusStore.inquiries.findIndex(
      (i) => String(i.id) === String(id) || String(i.inquiryId) === String(id)
    );
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: `Inquiry "${id}" not found.`,
      });
    }
    campusStore.inquiries[idx].status = requestedStatus;
    return res.json({
      success: true,
      message: `Inquiry ${id} marked as ${requestedStatus}.`,
      inquiry: formatInquiryRow(campusStore.inquiries[idx]),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteInquiry = async (req, res) => {
  try {
    const { id } = req.params;

    if (xBase.isMongoConnected) {
      const queryFilter = /^[0-9a-fA-F]{24}$/.test(id)
        ? { $or: [{ inquiryId: id }, { _id: id }] }
        : { inquiryId: id };

      const deleted = await Inquiry.findOneAndDelete(queryFilter).lean();
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: `Inquiry "${id}" not found.`,
        });
      }

      return res.json({
        success: true,
        message: `Inquiry ${id} permanently deleted.`,
      });
    }

    const idx = campusStore.inquiries.findIndex(
      (i) => String(i.id) === String(id) || String(i.inquiryId) === String(id)
    );
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: `Inquiry "${id}" not found.`,
      });
    }
    campusStore.inquiries.splice(idx, 1);
    return res.json({
      success: true,
      message: `Inquiry ${id} permanently deleted.`,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 16. ANONYMIZED REAL-DATA AI ANALYTICS SUMMARY
// ==========================================
export async function buildAdminAnalyticsSummary() {
  const settings = getAdminSystemSettings();
  const libOverview = getAdminLibraryOverview();

  const summary = {
    academicSession: settings.academicSession,
    generatedAt: new Date().toISOString(),
    overview: {
      totalStudents: 0,
      activeStudents: 0,
      totalFaculty: 0,
      totalDepartments: 0,
      totalCourses: 0,
      recordedLecturesCount: 0,
      studentsWithAttendanceCount: 0,
      attendanceAvgPct: null,
      below75AttendanceCount: null,
      declaredResultsCount: 0,
      averageCpi: null,
      passRatePct: null,
      distinctionCount: 0,
      atktCount: 0,
      feeTotalBilled: 0,
      feeTotalCollected: 0,
      feeTotalDue: 0,
      feeCollectionPct: null,
      libraryTitlesCount: libOverview.summary.totalTitles,
      libraryIssuedCount: libOverview.summary.issuedCopies,
      activePlacementDrivesCount: 0,
      highestPackageLpa: null,
      totalPlacementRegistrations: 0,
      noticesCount: 0,
      assignmentsCount: 0,
      inquiriesCount: 0,
      unreadInquiriesCount: 0,
    },
    departmentBreakdown: [],
    inquiryTopics: [],
  };

  if (xBase.isPostgresConnected) {
    const [
      coreRes,
      attStudentsRes,
      deptRowsRes,
      feeSummaryRes,
      resSummaryRes,
      placementRes,
    ] = await Promise.all([
      xBase.sql(`
        SELECT
          (SELECT COUNT(*)::int FROM students) AS total_students,
          (SELECT COUNT(*)::int FROM students WHERE COALESCE(status, 'Active') = 'Active') AS active_students,
          (SELECT COUNT(*)::int FROM faculty WHERE COALESCE(status, 'Active') = 'Active') AS active_faculty,
          (SELECT COUNT(*)::int FROM departments WHERE COALESCE(status, 'Active') <> 'Inactive') AS active_depts,
          (SELECT COUNT(*)::int FROM courses WHERE COALESCE(status, 'Active') <> 'Inactive') AS active_courses,
          (SELECT COUNT(*)::int FROM attendance_records) AS att_records,
          (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE lower(status) = 'present') / NULLIF(COUNT(*), 0), 1) FROM attendance_records) AS avg_att
      `),
      xBase.sql(`
        SELECT s.department_name,
               COUNT(ar.id)::int AS held,
               COUNT(ar.id) FILTER (WHERE lower(ar.status) = 'present')::int AS attended
        FROM students s
        LEFT JOIN attendance_records ar ON s.enrollment = ar.student_enrollment
        WHERE COALESCE(s.status, 'Active') = 'Active'
        GROUP BY s.id, s.department_name
        HAVING COUNT(ar.id) > 0;
      `),
      xBase.sql(`
        SELECT d.name AS department,
               (SELECT COUNT(*)::int FROM students s WHERE s.department_name = d.name AND COALESCE(s.status, 'Active') = 'Active') AS student_count,
               (SELECT COUNT(*)::int FROM faculty f WHERE f.department_name = d.name AND COALESCE(f.status, 'Active') = 'Active') AS faculty_count,
               (SELECT COUNT(*)::int FROM courses c WHERE c.department_name = d.name AND COALESCE(c.status, 'Active') <> 'Inactive') AS course_count,
               (SELECT ROUND(AVG(er.cpi)::numeric, 2)
                FROM exam_results er
                JOIN students s ON s.enrollment = er.enrollment
                WHERE s.department_name = d.name AND er.status <> 'Cancelled') AS avg_cpi,
               (SELECT COALESCE(SUM(fa.due_balance), 0)
                FROM fee_accounts fa
                JOIN students s ON s.enrollment = fa.enrollment
                WHERE s.department_name = d.name AND fa.status <> 'Cancelled') AS fee_due
        FROM departments d
        WHERE COALESCE(d.status, 'Active') <> 'Inactive'
        ORDER BY d.name ASC;
      `),
      xBase.sql(`
        SELECT COALESCE(SUM(term_fee), 0) AS billed,
               COALESCE(SUM(paid_amount), 0) AS collected,
               COALESCE(SUM(due_balance), 0) AS due
        FROM fee_accounts
        WHERE COALESCE(status, 'Pending') <> 'Cancelled';
      `),
      xBase.sql(`
        SELECT COUNT(*)::int AS total_results,
               ROUND(AVG(cpi)::numeric, 2) AS avg_cpi,
               COUNT(*) FILTER (WHERE status = 'Distinction')::int AS distinction_cnt,
               COUNT(*) FILTER (WHERE status = 'ATKT')::int AS atkt_cnt,
               COUNT(*) FILTER (WHERE status NOT IN ('ATKT', 'Pending', 'Cancelled'))::int AS pass_cnt
        FROM exam_results
        WHERE COALESCE(status, 'Pending') <> 'Cancelled';
      `),
      xBase.sql(`
        SELECT COUNT(*)::int AS active_drives,
               COALESCE(SUM(registered), 0)::int AS total_reg,
               MAX(COALESCE(package_lpa, NULLIF(regexp_replace(package, '[^0-9.]', '', 'g'), '')::numeric)) AS max_lpa
        FROM placement_drives
        WHERE COALESCE(is_archived, FALSE) = FALSE;
      `),
    ]);

    const core = coreRes?.rows?.[0] || {};
    summary.overview.totalStudents = Number(core.total_students || 0);
    summary.overview.activeStudents = Number(core.active_students || 0);
    summary.overview.totalFaculty = Number(core.active_faculty || 0);
    summary.overview.totalDepartments = Number(core.active_depts || 0);
    summary.overview.totalCourses = Number(core.active_courses || 0);
    summary.overview.recordedLecturesCount = Number(core.att_records || 0);
    summary.overview.attendanceAvgPct =
      core.avg_att !== null && core.avg_att !== undefined ? Number(core.avg_att) : null;

    const stuAttRows = attStudentsRes?.rows || [];
    summary.overview.studentsWithAttendanceCount = stuAttRows.length;
    if (stuAttRows.length > 0) {
      let below75Total = 0;
      const deptAttAgg = new Map();
      for (const r of stuAttRows) {
        const held = Number(r.held) || 0;
        const att = Number(r.attended) || 0;
        const pct = held > 0 ? Math.round((att / held) * 100) : 0;
        if (pct < 75) below75Total += 1;

        const dName = r.department_name || "General";
        const cur = deptAttAgg.get(dName) || { att: 0, held: 0, below75: 0 };
        cur.att += att;
        cur.held += held;
        if (pct < 75) cur.below75 += 1;
        deptAttAgg.set(dName, cur);
      }
      summary.overview.below75AttendanceCount = below75Total;

      summary.departmentBreakdown = (deptRowsRes?.rows || []).map((d) => {
        const da = deptAttAgg.get(d.department);
        return {
          department: d.department,
          studentCount: Number(d.student_count || 0),
          facultyCount: Number(d.faculty_count || 0),
          courseCount: Number(d.course_count || 0),
          attendancePct: da && da.held > 0 ? Number(((da.att / da.held) * 100).toFixed(1)) : null,
          below75Count: da ? da.below75 : null,
          avgCpi: d.avg_cpi !== null && d.avg_cpi !== undefined ? Number(d.avg_cpi) : null,
          feePendingDue: Number(d.fee_due || 0),
        };
      });
    } else {
      summary.departmentBreakdown = (deptRowsRes?.rows || []).map((d) => ({
        department: d.department,
        studentCount: Number(d.student_count || 0),
        facultyCount: Number(d.faculty_count || 0),
        courseCount: Number(d.course_count || 0),
        attendancePct: null,
        below75Count: null,
        avgCpi: d.avg_cpi !== null && d.avg_cpi !== undefined ? Number(d.avg_cpi) : null,
        feePendingDue: Number(d.fee_due || 0),
      }));
    }

    const resRow = resSummaryRes?.rows?.[0] || {};
    const totalRes = Number(resRow.total_results || 0);
    summary.overview.declaredResultsCount = totalRes;
    summary.overview.averageCpi =
      totalRes > 0 && resRow.avg_cpi !== null ? Number(resRow.avg_cpi) : null;
    summary.overview.distinctionCount = Number(resRow.distinction_cnt || 0);
    summary.overview.atktCount = Number(resRow.atkt_cnt || 0);
    summary.overview.passRatePct =
      totalRes > 0 ? Number(((Number(resRow.pass_cnt || 0) / totalRes) * 100).toFixed(1)) : null;

    const feeRow = feeSummaryRes?.rows?.[0] || {};
    const billed = Number(feeRow.billed || 0);
    const collected = Number(feeRow.collected || 0);
    const due = Number(feeRow.due || 0);
    summary.overview.feeTotalBilled = billed;
    summary.overview.feeTotalCollected = collected;
    summary.overview.feeTotalDue = due;
    summary.overview.feeCollectionPct =
      billed > 0 ? Number(((collected / billed) * 100).toFixed(1)) : null;

    const plcRow = placementRes?.rows?.[0] || {};
    summary.overview.activePlacementDrivesCount = Number(plcRow.active_drives || 0);
    summary.overview.totalPlacementRegistrations = Number(plcRow.total_reg || 0);
    summary.overview.highestPackageLpa =
      plcRow.max_lpa !== null && plcRow.max_lpa !== undefined ? Number(plcRow.max_lpa) : null;
  }

  if (xBase.isMongoConnected) {
    const [noticesCount, assignmentsCount, inquiriesDocs] = await Promise.all([
      Notice.countDocuments({ isArchived: { $ne: true } }),
      Assignment.countDocuments({}),
      Inquiry.find({}, { subject: 1, status: 1 }).lean(),
    ]);
    summary.overview.noticesCount = noticesCount;
    summary.overview.assignmentsCount = assignmentsCount;
    summary.overview.inquiriesCount = inquiriesDocs.length;
    summary.overview.unreadInquiriesCount = inquiriesDocs.filter(
      (i) => String(i.status || "").toLowerCase() === "unread"
    ).length;

    const topicCounts = new Map();
    for (const inq of inquiriesDocs) {
      const label = String(inq.subject || "General Inquiry").trim() || "General Inquiry";
      topicCounts.set(label, (topicCounts.get(label) || 0) + 1);
    }
    summary.inquiryTopics = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([topic, count]) => ({
        topic,
        count,
        sharePct: inquiriesDocs.length > 0 ? Number(((count / inquiriesDocs.length) * 100).toFixed(1)) : 0,
      }));
  }

  return summary;
}

export const getAdminAiAnalytics = async (req, res) => {
  try {
    const analytics = await buildAdminAnalyticsSummary();
    return res.json({ success: true, analytics });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
