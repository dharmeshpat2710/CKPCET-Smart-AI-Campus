import path from "path";
import fs from "fs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { campusStore } from "../data/store.js";
import { xBase } from "../config/xbase.js";
import { Assignment, Notice } from "../db/mongoSchemas.js";
import {
  getTodayTimetableForStudent,
  getUpcomingEventsForStudent,
  createEmailChangeOtpSession,
  verifyAndConsumeEmailChangeOtp,
  resolvePublicFileIfExists,
  getCourseCatalogMeta,
  getStudentMarksForCourse,
  getOrSeedSubjectAttendance,
  getWeeklyTimetableForStudent,
  getOrSeedStudentResults,
  getStudentNotificationSettings,
  updateStudentNotificationSettings,
  getStudentLibraryData,
  reserveLibraryBookForStudent,
  getStudentNoticeBookmarkIds,
  toggleStudentNoticeBookmark,
  getCourseStudyMaterialsByCourseCode,
  getCourseStudyMaterialById,
} from "../db/studentPortalSqlite.js";
import { PRIVATE_MATERIALS_DIR } from "../middleware/upload.js";
import { sendEmailChangeOtpEmail } from "../services/emailService.js";
import { doesNoticeMatchViewer, normalizeNoticeAudience } from "./noticeController.js";

const resolveStudentUser = (req) => {
  if (req.user) return req.user;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "ckpcet_super_secret_jwt_key_gtu_009_2026"
      );
      const user = campusStore.findUserById(decoded.id);
      if (user) return user;
    } catch (e) {}
  }

  const identifier =
    req.headers["x-user-enrollment"] ||
    req.headers["x-user-id"] ||
    req.query.enrollment ||
    req.query.email;
  if (identifier) {
    const user = campusStore.findUserByIdentifier(identifier, "student");
    if (user) return user;
  }

  return null;
};

export const getStudentDashboard = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const enrollment = String(user.enrollment);
    const email = user.email ? String(user.email) : "";
    const storeStudent = (campusStore.students || []).find(
      (s) => s.enrollment === enrollment
    );

    let profile = {
      enrollment,
      name: user.name || storeStudent?.name || "Student",
      email: email || storeStudent?.email || "",
      department: user.department || storeStudent?.department_name || "Information Technology",
      semester: Number(storeStudent?.semester) || 5,
      division: storeStudent?.division || "A",
      batch: storeStudent?.batch || "A1",
    };

    let attendancePercentage =
      storeStudent?.cumulative_attendance !== undefined &&
      storeStudent?.cumulative_attendance !== null
        ? Number(storeStudent.cumulative_attendance)
        : 0;
    let currentCpi =
      storeStudent?.cpi !== undefined && storeStudent?.cpi !== null
        ? Number(storeStudent.cpi)
        : 0;
    let feeStatus = storeStudent?.fee_status || "Pending";

    let pgStudentRes = null;
    let pgCreditRes = null;
    let mongoNotices = [];
    let mongoAssignments = [];

    // 1. Fetch student profile, credits, notices, and assignments in parallel
    await Promise.all([
      xBase.isPostgresConnected
        ? xBase
            .sql(
              `SELECT s.enrollment, s.name, s.email, s.department_name, s.semester, s.division, s.batch,
                      s.cpi, s.cumulative_attendance, s.fee_status, fa.due_balance
               FROM students s
               LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
               WHERE s.enrollment = $1 OR ($2 <> '' AND lower(s.email) = lower($2))
               ORDER BY CASE WHEN s.enrollment = $1 THEN 0 ELSE 1 END
               LIMIT 1;`,
              [enrollment, email]
            )
            .then((r) => {
              pgStudentRes = r;
            })
            .catch((pgErr) => {
              console.warn("PostgreSQL getStudentDashboard profile error:", pgErr.message);
            })
        : Promise.resolve(),
      xBase.isPostgresConnected
        ? xBase
            .sql(
              `SELECT COALESCE(SUM(total_credits), 0) AS total_credits,
                      COALESCE(SUM(earned_credits), 0) AS earned_credits
               FROM exam_results
               WHERE enrollment = $1;`,
              [enrollment]
            )
            .then((r) => {
              pgCreditRes = r;
            })
            .catch((pgErr) => {
              console.warn("PostgreSQL getStudentDashboard credits error:", pgErr.message);
            })
        : Promise.resolve(),
      xBase.isMongoConnected
        ? Notice.find({
            target: { $in: ["all", "student"] },
          })
            .sort({ createdAt: -1, noticeId: -1 })
            .limit(4)
            .lean()
            .then((docs) => {
              mongoNotices = docs || [];
            })
            .catch((mongoErr) => {
              console.warn("MongoDB getStudentDashboard notices error:", mongoErr.message);
            })
        : Promise.resolve(),
      xBase.isMongoConnected
        ? Assignment.find({})
            .sort({ createdAt: -1 })
            .lean()
            .then((docs) => {
              mongoAssignments = docs || [];
            })
            .catch((mongoErr) => {
              console.warn("MongoDB getStudentDashboard assignments error:", mongoErr.message);
            })
        : Promise.resolve(),
    ]);

    if (pgStudentRes?.rows?.length > 0) {
      const s = pgStudentRes.rows[0];
      profile = {
        enrollment: s.enrollment || enrollment,
        name: s.name || profile.name,
        email: s.email || profile.email,
        department: s.department_name || profile.department,
        semester: parseInt(String(s.semester), 10) || profile.semester,
        division: s.division || profile.division,
        batch: s.batch || profile.batch,
      };
      if (s.cumulative_attendance !== null && s.cumulative_attendance !== undefined) {
        const parsedAtt = Number(s.cumulative_attendance);
        if (Number.isFinite(parsedAtt)) attendancePercentage = parsedAtt;
      }
      if (s.cpi !== null && s.cpi !== undefined) {
        const parsedCpi = Number(s.cpi);
        if (Number.isFinite(parsedCpi)) currentCpi = parsedCpi;
      }
      if (s.fee_status) {
        feeStatus = s.fee_status;
      } else if (s.due_balance !== null && s.due_balance !== undefined) {
        feeStatus = Number(s.due_balance) <= 0 ? "Paid" : "Pending";
      }
    }

    // Ensure finite non-negative numbers without coercing 0 into a sample fallback
    attendancePercentage = Number.isFinite(attendancePercentage)
      ? Math.max(0, Math.min(100, attendancePercentage))
      : 0;
    currentCpi = Number.isFinite(currentCpi) ? Math.max(0, Math.min(10, currentCpi)) : 0;

    // 2. Credits completed & total credits for student's semester/records
    const storeExam = (campusStore.examResults || []).find(
      (r) => r.enrollment === enrollment
    );
    let totalCredits = Number(storeExam?.total_credits) || 0;
    let creditsCompleted = Number(storeExam?.earned_credits) || 0;

    if (xBase.isPostgresConnected) {
      if (pgCreditRes?.rows?.length > 0 && Number(pgCreditRes.rows[0].total_credits) > 0) {
        totalCredits = Number(pgCreditRes.rows[0].total_credits);
        creditsCompleted = Number(pgCreditRes.rows[0].earned_credits) || 0;
      } else {
        try {
          const courseCreditsRes = await xBase.sql(
            `SELECT COALESCE(SUM(credits), 0) AS sem_credits
             FROM courses
             WHERE lower(department_name) = lower($1) AND semester = $2;`,
            [profile.department, profile.semester]
          );
          const semCredits = Number(courseCreditsRes?.rows?.[0]?.sem_credits) || 0;
          if (semCredits > 0 && totalCredits === 0) {
            totalCredits = semCredits;
            creditsCompleted = 0;
          }
        } catch (pgErr) {
          console.warn("PostgreSQL getStudentDashboard semester credits error:", pgErr.message);
        }
      }
    }

    if (totalCredits === 0) {
      const deptCourses = (campusStore.courses || []).filter(
        (c) =>
          (!c.dept || c.dept.toLowerCase() === profile.department.toLowerCase()) &&
          (!c.sem || Number(c.sem) === Number(profile.semester))
      );
      totalCredits = deptCourses.reduce((sum, c) => sum + (Number(c.credits) || 4), 0);
    }
    if (creditsCompleted > totalCredits && totalCredits > 0) {
      creditsCompleted = totalCredits;
    }

    // 3. Notices for student (MongoDB -> campusStore fallback)
    let notices = mongoNotices.map((n) => ({
      id: n.noticeId || String(n._id),
      title: n.title,
      date: n.date,
      category: n.category || "Notice",
      isUrgent: Boolean(n.isUrgent || n.priority === "High"),
    }));
    if (notices.length === 0) {
      notices = (campusStore.getNotices() || [])
        .filter((n) => !n.target || n.target === "all" || n.target === "student")
        .slice(0, 4)
        .map((n, idx) => ({
          id: n.noticeId || n.id || idx + 1,
          title: n.title,
          date: n.date || "",
          category: n.category || "Notice",
          isUrgent: Boolean(n.isUrgent || n.priority === "High"),
        }));
    }

    // 4. Assignments per logged-in student (MongoDB -> campusStore fallback)
    let rawAssignments = mongoAssignments;
    if (!rawAssignments || rawAssignments.length === 0) {
      rawAssignments = campusStore.getAssignments() || [];
    }

    const mappedAssignments = rawAssignments.map((a, idx) => {
      const subs = Array.isArray(a.submissions)
        ? a.submissions
        : Array.isArray(a.submissionsList)
          ? a.submissionsList
          : [];
      const studentSub = subs.find(
        (s) => String(s.studentEnrollment || s.roll || "") === enrollment
      );
      const status = studentSub?.status || "Pending";
      return {
        id: a.assignmentId || String(a._id || a.id || idx + 1),
        assignmentId: a.assignmentId || String(a._id || a.id || idx + 1),
        title: a.title,
        subject: a.subject || a.course || "Course Assignment",
        dueDate: a.dueDate || "TBD",
        maxMarks: Number(a.maxMarks) || 30,
        marks: a.marks || `${Number(a.maxMarks) || 30} pts`,
        status,
      };
    });

    const pendingAssignmentsList = mappedAssignments.filter(
      (a) => a.status === "Pending"
    );
    const assignmentsTotal = mappedAssignments.length;
    const assignmentsSubmitted = assignmentsTotal - pendingAssignmentsList.length;

    // 5. Today's timetable & upcoming events (SQLite)
    const todayTimetable = getTodayTimetableForStudent({
      department: profile.department,
      semester: profile.semester,
      weekday: req.query.weekday,
    });
    const upcomingEvents = getUpcomingEventsForStudent({
      department: profile.department,
      todayIso: req.query.today,
    });

    res.json({
      success: true,
      dashboard: {
        profile: {
          ...profile,
          semesterLabel: `Semester ${profile.semester}`,
        },
        stats: {
          attendancePercentage,
          currentCpi,
          pendingAssignmentsCount: pendingAssignmentsList.length,
          feeStatus,
        },
        progress: {
          creditsCompleted,
          totalCredits,
          assignmentsSubmitted,
          assignmentsTotal,
        },
        todayTimetable,
        notices,
        pendingAssignments: pendingAssignmentsList.slice(0, 5),
        upcomingEvents,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const VALID_BLOOD_GROUPS = new Set([
  "O+",
  "O-",
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
]);

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export async function buildAuthenticatedStudentProfile(user) {
  const enrollment = String(user.enrollment || "");
  const storeStudent = (campusStore.students || []).find(
    (s) => s.enrollment === enrollment
  );

  let profile = {
    enrollment,
    name: user.name || storeStudent?.name || "Student",
    email: user.email || storeStudent?.email || "",
    collegeEmail: storeStudent?.college_email || `${enrollment}@ckpcet.ac.in`,
    mobile: storeStudent?.mobile || user.mobile || "",
    department: user.department || storeStudent?.department_name || "Information Technology",
    semester:
      typeof (storeStudent?.semester ?? user.semester) === "number"
        ? `Semester ${storeStudent?.semester ?? user.semester}`
        : storeStudent?.semester || user.semester || "Semester 5",
    division: storeStudent?.division || user.division || "A",
    batch: storeStudent?.batch || user.batch || "A1",
    gtuInstituteCode: "009",
    admissionCategory: "General / TFWS",
    acpcMeritRank: "2418",
    currentSpi:
      storeStudent?.spi !== null && storeStudent?.spi !== undefined
        ? Number(storeStudent.spi)
        : 0,
    currentCpi:
      storeStudent?.cpi !== null && storeStudent?.cpi !== undefined
        ? Number(storeStudent.cpi)
        : 0,
    cumulativeAttendance:
      storeStudent?.cumulative_attendance !== null &&
      storeStudent?.cumulative_attendance !== undefined
        ? Number(storeStudent.cumulative_attendance)
        : 0,
    feeStatus: storeStudent?.fee_status || "Pending",
    mentorFaculty: storeStudent?.mentor_faculty || "Department Mentor",
    bloodGroup: storeStudent?.blood_group || user.bloodGroup || "O+",
    address: storeStudent?.address || user.address || "",
    admissionYear: storeStudent?.admission_year
      ? String(storeStudent.admission_year)
      : user.admissionYear || "2024",
    status: "Active Regular Student",
  };

  if (xBase.isPostgresConnected) {
    try {
      const pgRes = await xBase.sql(
        `SELECT * FROM students
         WHERE enrollment = $1
         LIMIT 1;`,
        [enrollment]
      );
      if (pgRes?.rows?.length > 0) {
        const s = pgRes.rows[0];
        profile = {
          ...profile,
          enrollment: s.enrollment || enrollment,
          name: s.name || profile.name,
          email: s.email || profile.email,
          collegeEmail: s.college_email || profile.collegeEmail,
          mobile: s.mobile || profile.mobile,
          department: s.department_name || profile.department,
          semester:
            typeof s.semester === "number"
              ? `Semester ${s.semester}`
              : s.semester || profile.semester,
          division: s.division || profile.division,
          batch: s.batch || profile.batch,
          currentSpi:
            s.spi !== null && s.spi !== undefined
              ? parseFloat(s.spi)
              : profile.currentSpi,
          currentCpi:
            s.cpi !== null && s.cpi !== undefined
              ? parseFloat(s.cpi)
              : profile.currentCpi,
          cumulativeAttendance:
            s.cumulative_attendance !== null && s.cumulative_attendance !== undefined
              ? parseFloat(s.cumulative_attendance)
              : profile.cumulativeAttendance,
          feeStatus: s.fee_status || profile.feeStatus,
          mentorFaculty: s.mentor_faculty || profile.mentorFaculty,
          bloodGroup: s.blood_group || profile.bloodGroup,
          address: s.address || profile.address,
          admissionYear: s.admission_year
            ? String(s.admission_year)
            : profile.admissionYear,
        };
      }
    } catch (pgErr) {
      console.warn("PostgreSQL buildAuthenticatedStudentProfile error:", pgErr.message);
    }
  }

  return profile;
}

export const getStudentProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const profile = await buildAuthenticatedStudentProfile(user);
    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStudentProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const enrollment = String(user.enrollment);
    const currentProfile = await buildAuthenticatedStudentProfile(user);

    // Reject attempts to alter read-only name or unverified email directly
    if (
      req.body.name !== undefined &&
      String(req.body.name).trim() !== String(currentProfile.name || "").trim()
    ) {
      return res.status(400).json({
        success: false,
        field: "name",
        message: "Full name is read-only and cannot be modified.",
      });
    }

    if (
      req.body.email !== undefined &&
      String(req.body.email).trim().toLowerCase() !==
        String(currentProfile.email || "").trim().toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        field: "email",
        message: "Changing your email requires OTP verification.",
      });
    }

    const rawMobile = String(req.body.mobile ?? "").trim();
    const mobileDigits = rawMobile.replace(/\D/g, "");
    if (
      !rawMobile ||
      !/^\+?[0-9][0-9\s-]{8,17}$/.test(rawMobile) ||
      mobileDigits.length < 10 ||
      mobileDigits.length > 13
    ) {
      return res.status(400).json({
        success: false,
        field: "mobile",
        message: "Please enter a valid 10 to 13 digit mobile number.",
      });
    }

    const rawBloodGroup = String(
      req.body.bloodGroup ?? req.body.blood_group ?? ""
    )
      .trim()
      .toUpperCase();
    if (!VALID_BLOOD_GROUPS.has(rawBloodGroup)) {
      return res.status(400).json({
        success: false,
        field: "bloodGroup",
        message: "Please select a valid blood group (e.g., O+, A-, AB+).",
      });
    }

    const rawAddress = String(req.body.address ?? "").trim();
    if (rawAddress.length < 5 || rawAddress.length > 250) {
      return res.status(400).json({
        success: false,
        field: "address",
        message: "Residential address must be between 5 and 250 characters.",
      });
    }

    // Persist only mobile, blood_group, and address for authenticated student
    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `UPDATE students
         SET mobile = $1,
             blood_group = $2,
             address = $3
         WHERE enrollment = $4;`,
        [rawMobile, rawBloodGroup, rawAddress, enrollment]
      );
    }

    const stuIdx = (campusStore.students || []).findIndex(
      (s) => s.enrollment === enrollment
    );
    if (stuIdx !== -1) {
      campusStore.students[stuIdx] = {
        ...campusStore.students[stuIdx],
        mobile: rawMobile,
        blood_group: rawBloodGroup,
        bloodGroup: rawBloodGroup,
        address: rawAddress,
      };
    }

    const userIdx = (campusStore.users || []).findIndex((u) => u.id === user.id);
    if (userIdx !== -1) {
      campusStore.users[userIdx] = {
        ...campusStore.users[userIdx],
        mobile: rawMobile,
        bloodGroup: rawBloodGroup,
        address: rawAddress,
      };
    }

    if (enrollment === "240090116038") {
      campusStore.studentProfile = {
        ...campusStore.studentProfile,
        mobile: rawMobile,
        bloodGroup: rawBloodGroup,
        blood_group: rawBloodGroup,
        address: rawAddress,
      };
    }

    const updatedProfile = await buildAuthenticatedStudentProfile({
      ...user,
      mobile: rawMobile,
      bloodGroup: rawBloodGroup,
      address: rawAddress,
    });

    res.json({
      success: true,
      message: "Student profile updated successfully.",
      profile: updatedProfile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const requestStudentEmailChangeOtp = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const newEmail = String(req.body.newEmail || "").trim().toLowerCase();
    if (!newEmail || newEmail.length > 120 || !EMAIL_PATTERN.test(newEmail)) {
      return res.status(400).json({
        success: false,
        field: "newEmail",
        message: "Please enter a valid email address.",
      });
    }

    const currentProfile = await buildAuthenticatedStudentProfile(user);
    if (newEmail === String(currentProfile.email || "").trim().toLowerCase()) {
      return res.status(400).json({
        success: false,
        field: "newEmail",
        message: "This is already your active email address.",
      });
    }

    const duplicateUser = (campusStore.users || []).find(
      (u) =>
        u.id !== user.id &&
        ((u.email && u.email.toLowerCase() === newEmail) ||
          (u.secondaryEmail && u.secondaryEmail.toLowerCase() === newEmail) ||
          (u.secondary_email && u.secondary_email.toLowerCase() === newEmail))
    );
    if (duplicateUser) {
      return res.status(409).json({
        success: false,
        field: "newEmail",
        message: "This email address is already linked to another account.",
      });
    }

    if (xBase.isPostgresConnected) {
      const dupPg = await xBase.sql(
        `SELECT enrollment FROM students WHERE lower(email) = $1 AND enrollment <> $2 LIMIT 1;`,
        [newEmail, String(user.enrollment)]
      );
      if (dupPg?.rows?.length > 0) {
        return res.status(409).json({
          success: false,
          field: "newEmail",
          message: "This email address is already registered to another student.",
        });
      }
    }

    const session = createEmailChangeOtpSession({
      userId: user.id,
      enrollment: user.enrollment,
      newEmail,
    });
    if (!session.allowed) {
      return res.status(429).json({
        success: false,
        retryAfterSeconds: session.retryAfterSeconds,
        message: session.message,
      });
    }

    console.log(
      `\n✉️ [EMAIL CHANGE OTP] Student ${currentProfile.name} (${user.enrollment}) -> ${newEmail} | OTP: ${session.otpCode}\n`
    );

    await sendEmailChangeOtpEmail({
      email: newEmail,
      name: currentProfile.name,
      otpCode: session.otpCode,
      enrollment: user.enrollment,
    }).catch(() => {});

    res.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${newEmail}.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyStudentEmailChangeOtp = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const newEmail = String(req.body.newEmail || "").trim().toLowerCase();
    const otpCode = String(req.body.otpCode || "").trim();

    if (!newEmail || !EMAIL_PATTERN.test(newEmail)) {
      return res.status(400).json({
        success: false,
        field: "newEmail",
        message: "Please enter a valid email address.",
      });
    }
    if (!/^\d{6}$/.test(otpCode)) {
      return res.status(400).json({
        success: false,
        field: "otpCode",
        message: "Please enter the 6-digit numeric OTP code.",
      });
    }

    const check = verifyAndConsumeEmailChangeOtp({
      userId: user.id,
      newEmail,
      otpCode,
    });
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        field: "otpCode",
        message: check.message,
      });
    }

    const enrollment = String(user.enrollment);

    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `UPDATE students SET email = $1 WHERE enrollment = $2;`,
        [check.verifiedEmail, enrollment]
      );
      await xBase.sql(
        `UPDATE users SET email = $1 WHERE id = $2 OR enrollment = $3;`,
        [check.verifiedEmail, user.id, enrollment]
      );
    }

    const stuIdx = (campusStore.students || []).findIndex(
      (s) => s.enrollment === enrollment
    );
    if (stuIdx !== -1) {
      campusStore.students[stuIdx].email = check.verifiedEmail;
    }

    const userIdx = (campusStore.users || []).findIndex((u) => u.id === user.id);
    if (userIdx !== -1) {
      campusStore.users[userIdx].email = check.verifiedEmail;
    }

    if (enrollment === "240090116038") {
      campusStore.studentProfile = {
        ...campusStore.studentProfile,
        email: check.verifiedEmail,
      };
    }

    const updatedProfile = await buildAuthenticatedStudentProfile({
      ...user,
      email: check.verifiedEmail,
    });

    res.json({
      success: true,
      message: "Email address verified and updated successfully.",
      profile: updatedProfile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

function normalizeProgressPct(val) {
  const num = parseFloat(String(val ?? "").replace(/%/g, "").trim());
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function parseDeadlineEndMs(dueDateRaw) {
  if (!dueDateRaw) return null;
  const str = String(dueDateRaw).trim();
  if (!str) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoMatch) {
    const [, y, m, d] = isoMatch.map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  if (!/[T:\d]{2}:\d{2}/.test(str)) {
    parsed.setHours(23, 59, 59, 999);
  }
  return parsed.getTime();
}

function cleanupUploadedFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      // ignore cleanup errors
    }
  }
}

export async function buildStudentCoursesList(profile) {
  const enrollment = String(profile.enrollment);
  const semesterNum = parseInt(String(profile.semester).replace(/\D/g, ""), 10) || 5;
  const department = String(profile.department || "Information Technology");

  let rawCourses = [];
  let facultyMap = new Map();
  let pgAttRows = [];
  let rawAssignments = [];

  await Promise.all([
    xBase.isPostgresConnected
      ? xBase
          .sql(
            `SELECT * FROM courses
             WHERE lower(department_name) = lower($1) AND semester = $2
             ORDER BY id ASC;`,
            [department, semesterNum]
          )
          .then((pgCourses) => {
            if (pgCourses?.rows?.length > 0) {
              rawCourses = pgCourses.rows;
            }
          })
          .catch((pgErr) => {
            console.warn("PostgreSQL buildStudentCoursesList courses error:", pgErr.message);
          })
      : Promise.resolve(),
    xBase.isPostgresConnected
      ? xBase
          .sql(`SELECT * FROM faculty;`)
          .then((pgFaculty) => {
            for (const f of pgFaculty?.rows || []) {
              if (f.faculty_id) facultyMap.set(String(f.faculty_id).toLowerCase(), f);
              if (f.name) facultyMap.set(String(f.name).toLowerCase(), f);
            }
          })
          .catch((pgErr) => {
            console.warn("PostgreSQL buildStudentCoursesList faculty error:", pgErr.message);
          })
      : Promise.resolve(),
    xBase.isPostgresConnected
      ? xBase
          .sql(
            `SELECT course_code, course_name,
                    COUNT(*)::int AS total,
                    SUM(CASE WHEN lower(status) = 'present' THEN 1 ELSE 0 END)::int AS attended
             FROM attendance_records
             WHERE student_enrollment = $1
             GROUP BY course_code, course_name;`,
            [enrollment]
          )
          .then((pgAtt) => {
            pgAttRows = pgAtt?.rows || [];
          })
          .catch((pgErr) => {
            console.warn("PostgreSQL attendance aggregate error:", pgErr.message);
          })
      : Promise.resolve(),
    xBase.isMongoConnected
      ? Assignment.find({})
          .lean()
          .then((docs) => {
            rawAssignments = docs || [];
          })
          .catch(() => {
            rawAssignments = [];
          })
      : Promise.resolve(),
  ]);

  if (rawCourses.length === 0) {
    rawCourses = (campusStore.courses || []).filter(
      (c) =>
        String(c.department_name || c.dept || "").toLowerCase() ===
          department.toLowerCase() &&
        Number(c.semester || c.sem) === semesterNum
    );
  }

  for (const f of campusStore.faculty || []) {
    if (f.faculty_id && !facultyMap.has(String(f.faculty_id).toLowerCase())) {
      facultyMap.set(String(f.faculty_id).toLowerCase(), f);
    }
    if (f.name && !facultyMap.has(String(f.name).toLowerCase())) {
      facultyMap.set(String(f.name).toLowerCase(), f);
    }
  }

  // Subject attendance (PG attendance_records overlaid on seeded SQLite attendance)
  const seededAtt = getOrSeedSubjectAttendance(enrollment, rawCourses);
  const attMap = new Map(seededAtt.map((a) => [String(a.code), { ...a }]));

  for (const r of pgAttRows) {
    if (Number(r.total) >= 3) {
      attMap.set(String(r.course_code), {
        code: String(r.course_code),
        name: r.course_name,
        attended: Number(r.attended),
        total: Number(r.total),
      });
    }
  }

  if (!rawAssignments || rawAssignments.length === 0) {
    rawAssignments = campusStore.getAssignments() || [];
  }

  return rawCourses.map((c) => {
    const code = String(c.code || c.id);
    const facRecord =
      facultyMap.get(String(c.faculty_id || "").toLowerCase()) ||
      facultyMap.get(String(c.faculty_name || "").toLowerCase()) ||
      null;
    const meta = getCourseCatalogMeta(c);
    const marks = getStudentMarksForCourse(enrollment, code);
    const subjAtt = attMap.get(code) || {
      attended: Number(c.completed_lectures) || 0,
      total: Number(c.total_lectures) || 0,
    };
    const attPct =
      subjAtt.total > 0
        ? Math.round((subjAtt.attended / subjAtt.total) * 100)
        : 0;

    const courseAsgs = rawAssignments.filter(
      (a) =>
        String(a.courseCode || "") === code ||
        String(a.course || a.subject || "").toLowerCase() ===
          String(c.name || "").toLowerCase()
    );
    const pendingCount = courseAsgs.filter((a) => {
      const subs = Array.isArray(a.submissions)
        ? a.submissions
        : Array.isArray(a.submissionsList)
          ? a.submissionsList
          : [];
      const mine = subs.find(
        (s) => String(s.studentEnrollment || s.roll || "") === enrollment
      );
      return !mine || mine.status === "Pending";
    }).length;

    return {
      id: code,
      numericId: c.id,
      code,
      title: c.name,
      shortName: c.short_name || code,
      semester: `Semester ${c.semester || semesterNum}`,
      semesterNumber: Number(c.semester || semesterNum),
      department: c.department_name || department,
      credits: Number(c.credits) || 4,
      schedule: c.schedule || "Schedule TBA",
      room: c.room || "Academic Block",
      progress: normalizeProgressPct(c.progress_pct),
      totalLectures: subjAtt.total,
      present: subjAtt.attended,
      absent: Math.max(0, subjAtt.total - subjAtt.attended),
      attendancePercentage: attPct,
      description: meta.description,
      syllabusUrl: meta.syllabusUrl,
      hasSyllabus: meta.hasSyllabus,
      assignmentsCount: courseAsgs.length,
      pendingAssignmentsCount: pendingCount,
      marks,
      faculty: {
        id: facRecord?.faculty_id || c.faculty_id || "",
        name: facRecord?.name || c.faculty_name || "Department Faculty",
        designation: facRecord?.designation || "Assistant Professor",
        qualification:
          facRecord?.qualifications || "M.Tech / Ph.D. (Engineering)",
        experience: facRecord?.experience_years
          ? `${facRecord.experience_years} Years`
          : "5+ Years",
        email: facRecord?.college_email || facRecord?.email || "faculty@ckpcet.ac.in",
        cabin: facRecord?.office_location || c.room || "Academic Block",
      },
    };
  });
}

export const getStudentCourses = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const profile = await buildAuthenticatedStudentProfile(user);
    const courses = await buildStudentCoursesList(profile);

    res.json({
      success: true,
      department: profile.department,
      semester: profile.semester,
      courses,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentCourseById = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const { id } = req.params;
    const profile = await buildAuthenticatedStudentProfile(user);
    const courses = await buildStudentCoursesList(profile);
    const matched = courses.find(
      (c) =>
        String(c.id).toLowerCase() === String(id).toLowerCase() ||
        String(c.code).toLowerCase() === String(id).toLowerCase() ||
        String(c.numericId) === String(id)
    );

    if (!matched) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    const sqliteMaterials = getCourseStudyMaterialsByCourseCode(matched.code);
    const materials = sqliteMaterials.map((m) => ({
      id: m.id,
      materialId: m.materialId,
      title: m.title,
      type: m.type,
      format: m.format,
      fileName: m.fileName,
      size: m.size,
      uploadedAt: m.uploaded,
      uploadedBy: m.uploadedBy,
      downloadUrl: `/student/courses/${encodeURIComponent(matched.code)}/materials/${encodeURIComponent(m.materialId)}/download`,
    }));

    res.json({ success: true, course: { ...matched, materials } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const downloadStudentCourseMaterial = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const { id, materialId } = req.params;
    const profile = await buildAuthenticatedStudentProfile(user);
    const courses = await buildStudentCoursesList(profile);
    const matched = courses.find(
      (c) =>
        String(c.id).toLowerCase() === String(id).toLowerCase() ||
        String(c.code).toLowerCase() === String(id).toLowerCase() ||
        String(c.numericId) === String(id)
    );

    if (!matched) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not enrolled in this course.",
      });
    }

    const material = getCourseStudyMaterialById(materialId);
    if (
      !material ||
      String(material.courseCode).toLowerCase() !== String(matched.code).toLowerCase()
    ) {
      return res.status(404).json({
        success: false,
        message: "Study material not found for this course.",
      });
    }

    const safeStored = path.basename(material.storedFilename || "");
    const absPath = path.join(PRIVATE_MATERIALS_DIR, safeStored);
    if (!safeStored || !fs.existsSync(absPath)) {
      return res.status(404).json({
        success: false,
        message: "Uploaded file no longer exists on the server.",
      });
    }

    return res.download(absPath, material.fileName || safeStored);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentAttendance = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const profile = await buildAuthenticatedStudentProfile(user);
    const courses = await buildStudentCoursesList(profile);
    const subjects = courses.map((c) => ({
      code: c.code,
      name: c.title,
      attended: c.present,
      total: c.totalLectures,
      percentage: c.attendancePercentage,
    }));

    const totalLecturesHeld = subjects.reduce((sum, s) => sum + s.total, 0);
    const totalLecturesAttended = subjects.reduce(
      (sum, s) => sum + s.attended,
      0
    );
    const overallPercentage =
      totalLecturesHeld > 0
        ? Math.round((totalLecturesAttended / totalLecturesHeld) * 100)
        : 0;

    res.json({
      success: true,
      attendance: {
        enrollment: profile.enrollment,
        semester: profile.semester,
        department: profile.department,
        overallPercentage,
        totalLecturesHeld,
        totalLecturesAttended,
        subjects,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

function formatStudentAssignment(a, enrollment, idx = 0) {
  const subs = Array.isArray(a.submissions)
    ? a.submissions
    : Array.isArray(a.submissionsList)
      ? a.submissionsList
      : [];

  const rawSub = subs.find(
    (s) => String(s.studentEnrollment || s.roll || "") === enrollment
  );

  // Never include submissions of other students
  const ownSubmission = rawSub
    ? {
        studentEnrollment: rawSub.studentEnrollment || rawSub.roll || enrollment,
        studentName: rawSub.studentName || rawSub.name || "",
        submittedAt: rawSub.submittedAt || null,
        file: rawSub.file || "",
        fileUrl: resolvePublicFileIfExists(rawSub.fileUrl),
        grade: rawSub.grade || "Pending",
        marksObtained:
          rawSub.marksObtained !== undefined ? rawSub.marksObtained : null,
        feedback: rawSub.feedback || "",
        status: rawSub.status || "Submitted",
      }
    : null;

  const deadlineMs = parseDeadlineEndMs(a.dueDate);
  const isPastDue = Boolean(deadlineMs && Date.now() > deadlineMs);
  const verifiedPdf = resolvePublicFileIfExists(a.pdf);

  return {
    id: a.assignmentId || String(a._id || a.id || idx + 1),
    assignmentId: a.assignmentId || String(a._id || a.id || idx + 1),
    title: a.title,
    course: a.course || a.subject || "Course Assignment",
    courseCode: a.courseCode || "",
    subject: a.subject || a.course || "Course Assignment",
    dueDate: a.dueDate || "TBD",
    isPastDue,
    marks: a.marks || `${a.maxMarks || 30} pts`,
    maxMarks: Number(a.maxMarks) || 30,
    status: ownSubmission ? ownSubmission.status : "Pending",
    submission: ownSubmission,
    faculty: a.faculty || "Course Faculty",
    description: a.description || a.instructions || "",
    pdfUrl: verifiedPdf,
    hasPdf: Boolean(verifiedPdf),
  };
}

export const getStudentAssignments = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const enrollment = String(user.enrollment);
    let rawAssignments = null;

    if (xBase.isMongoConnected) {
      try {
        const dbAssignments = await Assignment.find()
          .lean()
          .sort({ createdAt: -1 });
        if (dbAssignments && dbAssignments.length > 0) {
          rawAssignments = dbAssignments;
        }
      } catch (err) {
        console.warn("MongoDB getStudentAssignments fallback:", err.message);
      }
    }

    if (!rawAssignments) {
      rawAssignments = campusStore.getAssignments() || [];
    }

    const assignments = rawAssignments.map((a, idx) =>
      formatStudentAssignment(a, enrollment, idx)
    );

    res.json({ success: true, count: assignments.length, assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentAssignmentById = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const { id } = req.params;
    const enrollment = String(user.enrollment);
    let matched = null;

    if (xBase.isMongoConnected) {
      try {
        const query = { $or: [{ assignmentId: id }] };
        if (mongoose.isValidObjectId(id)) {
          query.$or.push({ _id: id });
        }
        matched = await Assignment.findOne(query).lean();
      } catch (err) {
        console.warn("MongoDB getStudentAssignmentById error:", err.message);
      }
    }

    if (!matched) {
      matched = (campusStore.getAssignments() || []).find(
        (a) =>
          String(a.assignmentId) === String(id) || String(a.id) === String(id)
      );
    }

    if (!matched) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found.",
      });
    }

    res.json({
      success: true,
      assignment: formatStudentAssignment(matched, enrollment, 0),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const submitAssignment = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      cleanupUploadedFile(req.file);
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const { id } = req.params;
    const enrollment = String(user.enrollment);
    const studentName = String(user.name || "Student");
    const remarks = String(req.body.remarks || "").trim().slice(0, 500);

    // Require an actual uploaded file (never synthesize fake filenames)
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message:
          "Please attach a valid file (PDF, DOCX, ZIP, or RAR, max 10 MB) to submit.",
      });
    }

    let asgDoc = null;
    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) {
        query.$or.push({ _id: id });
      }
      asgDoc = await Assignment.findOne(query);
    }

    const storeAsg = (campusStore.getAssignments() || []).find(
      (a) => String(a.assignmentId) === String(id) || String(a.id) === String(id)
    );

    const targetMeta = asgDoc || storeAsg;
    if (!targetMeta) {
      cleanupUploadedFile(req.file);
      return res.status(404).json({
        success: false,
        message: "Assignment not found.",
      });
    }

    // Block resubmission after grading
    const existingSubs = Array.isArray(targetMeta.submissions)
      ? targetMeta.submissions
      : Array.isArray(targetMeta.submissionsList)
        ? targetMeta.submissionsList
        : [];
    const existingMine = existingSubs.find(
      (s) => String(s.studentEnrollment || s.roll || "") === enrollment
    );
    if (
      existingMine &&
      (existingMine.status === "Graded" || existingMine.status === "Evaluated")
    ) {
      cleanupUploadedFile(req.file);
      return res.status(403).json({
        success: false,
        message:
          "This assignment has already been graded and cannot be resubmitted.",
      });
    }

    // Enforce deadline on the server
    const deadlineMs = parseDeadlineEndMs(targetMeta.dueDate);
    if (deadlineMs && Date.now() > deadlineMs) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: `Submission deadline (${targetMeta.dueDate}) has passed.`,
      });
    }

    const fileName = req.file.originalname;
    const fileUrl = `/uploads/${req.file.filename}`;

    const submissionRecord = {
      studentEnrollment: enrollment,
      studentName,
      submittedAt: new Date(),
      fileUrl,
      file: fileName,
      grade: "Pending",
      marksObtained: null,
      feedback: remarks,
      status: "Submitted",
    };

    if (asgDoc) {
      if (!Array.isArray(asgDoc.submissions)) asgDoc.submissions = [];
      const subIdx = asgDoc.submissions.findIndex(
        (s) => s.studentEnrollment === enrollment
      );
      if (subIdx !== -1) {
        asgDoc.submissions[subIdx] = {
          ...asgDoc.submissions[subIdx],
          ...submissionRecord,
        };
      } else {
        asgDoc.submissions.push(submissionRecord);
      }
      await asgDoc.save();
    }

    if (storeAsg) {
      campusStore.submitAssignment(id, {
        ...submissionRecord,
        roll: enrollment,
        name: studentName,
      });
    }

    res.json({
      success: true,
      message: "Assignment submitted successfully to course faculty.",
      submission: submissionRecord,
    });
  } catch (error) {
    cleanupUploadedFile(req.file);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentResults = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const [profile, pgExamRows] = await Promise.all([
      buildAuthenticatedStudentProfile(user),
      xBase.isPostgresConnected
        ? xBase
            .sql(
              `SELECT semester, spi, cpi, total_credits, earned_credits, status, exam_session
               FROM exam_results
               WHERE enrollment = $1
               ORDER BY semester DESC;`,
              [String(user.enrollment)]
            )
            .then((pgRes) => pgRes?.rows || [])
            .catch((pgErr) => {
              console.warn("PostgreSQL getStudentResults error:", pgErr.message);
              return [];
            })
        : Promise.resolve([]),
    ]);

    const terms = getOrSeedStudentResults({
      enrollment: profile.enrollment,
      department: profile.department,
      currentSemester: profile.semester,
      pgExamRows,
    });

    res.json({
      success: true,
      enrollment: profile.enrollment,
      studentName: profile.name,
      department: profile.department,
      terms,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentTimetable = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const profile = await buildAuthenticatedStudentProfile(user);
    const schedule = getWeeklyTimetableForStudent({
      department: profile.department,
      semester: profile.semester,
    });

    res.json({
      success: true,
      enrollment: profile.enrollment,
      department: profile.department,
      semester: profile.semester,
      schedule,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const TERM_DUE_DATE_ISO = "2026-08-10";
const TERM_DUE_DATE_DISPLAY = "Due on 10 Aug 2026";
const ALLOWED_PAYMENT_MODES = new Set([
  "Online UPI",
  "Debit / Credit Card",
  "Net Banking",
]);

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const getStudentFees = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const enrollment = String(user.enrollment);
    const [profile, accRes, txnRes] = await Promise.all([
      buildAuthenticatedStudentProfile(user),
      xBase.isPostgresConnected
        ? xBase
            .sql(
              `SELECT s.fee_status,
                      COALESCE(fa.term_fee, 46200) AS term_fee,
                      COALESCE(fa.due_balance, CASE WHEN s.fee_status = 'Paid' THEN 0 ELSE 46200 END) AS due_balance
               FROM students s
               LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
               WHERE s.enrollment = $1
               LIMIT 1;`,
              [enrollment]
            )
            .catch((pgErr) => {
              console.warn("PostgreSQL getStudentFees account error:", pgErr.message);
              return null;
            })
        : Promise.resolve(null),
      xBase.isPostgresConnected
        ? xBase
            .sql(
              `SELECT * FROM fee_transactions
               WHERE enrollment = $1
               ORDER BY date DESC, id DESC;`,
              [enrollment]
            )
            .catch((pgErr) => {
              console.warn("PostgreSQL getStudentFees txns error:", pgErr.message);
              return null;
            })
        : Promise.resolve(null),
    ]);

    const semesterNum =
      parseInt(String(profile.semester).replace(/\D/g, ""), 10) || 5;
    const semesterLabel = `Semester ${semesterNum}`;

    let studentFeeStatus = profile.feeStatus || "Pending";
    let termFee = 46200;
    let dueBalance = studentFeeStatus === "Paid" ? 0 : 46200;
    let feeHistory = [];

    if (xBase.isPostgresConnected) {
      if (accRes?.rows?.length > 0) {
        const row = accRes.rows[0];
        termFee = Number(row.term_fee) || 46200;
        dueBalance = Number(row.due_balance);
        if (!Number.isFinite(dueBalance)) {
          dueBalance = row.fee_status === "Paid" ? 0 : termFee;
        }
        studentFeeStatus =
          row.fee_status || (dueBalance <= 0 ? "Paid" : "Pending");
      }

      for (const [idx, t] of (txnRes?.rows || []).entries()) {
          const rawNum = parseFloat(String(t.amount || "").replace(/[^0-9.]/g, ""));
          const amountNumber = Number.isFinite(rawNum) ? rawNum : 0;
          const isPaid = ["paid", "success"].includes(
            String(t.status || "").toLowerCase()
          );
          const semText = String(t.term || semesterLabel);
          const formattedSem = /^\d+$/.test(semText.trim())
            ? `Semester ${semText.trim()}`
            : semText;

          feeHistory.push({
            id: t.id || `txn_${idx}`,
            semester: formattedSem,
            amountNumber,
            amount: `₹${amountNumber.toLocaleString("en-IN")}`,
            date: t.date
              ? new Date(t.date).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "Recorded",
            status: isPaid ? "Paid" : "Pending",
            txnId: isPaid ? t.txn_id || `TXN${idx + 1}` : "-",
            mode: isPaid ? t.mode || "Online Payment" : "-",
            receiptNo: isPaid ? t.receipt_no || `CKPCET/FEE/${t.id || idx + 1}` : null,
            canDownloadReceipt: isPaid,
          });
        }
    }

    const todayIso = getTodayIsoDate();
    const isUnpaid = studentFeeStatus !== "Paid" || dueBalance > 0;
    const isOverdue = isUnpaid && todayIso > TERM_DUE_DATE_ISO;

    if (isUnpaid) {
      const unpaidAmount = dueBalance > 0 ? dueBalance : termFee;
      const unpaidStatus = isOverdue ? "Overdue" : "Pending";
      feeHistory.unshift({
        id: `due_sem_${semesterNum}`,
        semester: semesterLabel,
        amountNumber: unpaidAmount,
        amount: `₹${unpaidAmount.toLocaleString("en-IN")}`,
        date: TERM_DUE_DATE_DISPLAY,
        dueDateIso: TERM_DUE_DATE_ISO,
        isOverdue,
        status: unpaidStatus,
        txnId: "-",
        mode: "-",
        receiptNo: null,
        canDownloadReceipt: false,
      });
    } else if (feeHistory.length === 0) {
      // Paid in student master without a row yet in fee_transactions
      feeHistory.push({
        id: `paid_sem_${semesterNum}`,
        semester: semesterLabel,
        amountNumber: termFee,
        amount: `₹${termFee.toLocaleString("en-IN")}`,
        date: "Recorded",
        status: "Paid",
        txnId: `TXN-${enrollment.slice(-6)}`,
        mode: "Accounts Office Verified",
        receiptNo: `CKPCET/FEE/2026/${enrollment.slice(-4)}`,
        canDownloadReceipt: true,
      });
    }

    // Calculate totals strictly from displayed fee records
    const totalBilledNum = feeHistory.reduce((sum, r) => sum + r.amountNumber, 0);
    const totalPaidNum = feeHistory
      .filter((r) => r.status === "Paid")
      .reduce((sum, r) => sum + r.amountNumber, 0);
    const totalDueNum = feeHistory
      .filter((r) => r.status !== "Paid")
      .reduce((sum, r) => sum + r.amountNumber, 0);

    const overallStatus = isUnpaid
      ? isOverdue
        ? "Overdue"
        : "Pending"
      : "Paid";

    res.json({
      success: true,
      enrollment,
      studentName: profile.name,
      department: profile.department,
      currentSemester: semesterLabel,
      status: overallStatus,
      isPaid: !isUnpaid,
      isOverdue,
      dueDate: "10 Aug 2026",
      termFeeNumber: dueBalance > 0 ? dueBalance : termFee,
      termFee: `₹${(dueBalance > 0 ? dueBalance : termFee).toLocaleString("en-IN")}`,
      totalFeesNumber: totalBilledNum,
      totalFees: `₹${totalBilledNum.toLocaleString("en-IN")}`,
      paidAmountNumber: totalPaidNum,
      paidAmount: `₹${totalPaidNum.toLocaleString("en-IN")}`,
      dueBalanceNumber: totalDueNum,
      dueBalance: `₹${totalDueNum.toLocaleString("en-IN")}`,
      feeHistory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const payStudentFee = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const mode = String(req.body.mode || "").trim();
    if (!ALLOWED_PAYMENT_MODES.has(mode)) {
      return res.status(400).json({
        success: false,
        message:
          "Please select a valid demo payment mode (Online UPI, Debit / Credit Card, or Net Banking).",
      });
    }

    const profile = await buildAuthenticatedStudentProfile(user);
    const enrollment = String(profile.enrollment);
    const semesterNum =
      parseInt(String(profile.semester).replace(/\D/g, ""), 10) || 5;
    const semesterLabel = `Semester ${semesterNum}`;

    // Server determines current due balance and blocks duplicate payment
    let currentFeeStatus = profile.feeStatus || "Pending";
    let termFee = 46200;
    let dueBalance = currentFeeStatus === "Paid" ? 0 : 46200;

    if (xBase.isPostgresConnected) {
      const accRes = await xBase.sql(
        `SELECT s.fee_status,
                COALESCE(fa.term_fee, 46200) AS term_fee,
                COALESCE(fa.due_balance, CASE WHEN s.fee_status = 'Paid' THEN 0 ELSE 46200 END) AS due_balance
         FROM students s
         LEFT JOIN fee_accounts fa ON s.enrollment = fa.enrollment
         WHERE s.enrollment = $1
         LIMIT 1;`,
        [enrollment]
      );
      if (accRes?.rows?.length > 0) {
        const row = accRes.rows[0];
        termFee = Number(row.term_fee) || 46200;
        dueBalance = Number(row.due_balance);
        if (!Number.isFinite(dueBalance)) {
          dueBalance = row.fee_status === "Paid" ? 0 : termFee;
        }
        currentFeeStatus =
          row.fee_status || (dueBalance <= 0 ? "Paid" : "Pending");
      }
    }

    if (currentFeeStatus === "Paid" && dueBalance <= 0) {
      return res.status(400).json({
        success: false,
        message: `${semesterLabel} fee is already paid. Duplicate payments are not allowed.`,
      });
    }

    const amountToCharge = dueBalance > 0 ? dueBalance : termFee;
    const txnId = `TXN${crypto.randomInt(100000000, 1000000000)}`;
    const receiptNo = `CKPCET/FEE/2026/${crypto.randomInt(1000, 9999)}`;
    const todayIso = getTodayIsoDate();

    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `UPDATE students SET fee_status = 'Paid' WHERE enrollment = $1;`,
        [enrollment]
      );

      await xBase.sql(
        `INSERT INTO fee_accounts (enrollment, term_fee, paid_amount, due_balance, status, last_payment_date)
         VALUES ($1, $2, $2, 0, 'Paid', $3)
         ON CONFLICT (enrollment) DO UPDATE
         SET paid_amount = fee_accounts.paid_amount + $2,
             due_balance = 0,
             status = 'Paid',
             last_payment_date = EXCLUDED.last_payment_date;`,
        [enrollment, amountToCharge, todayIso]
      );

      await xBase.sql(
        `INSERT INTO fee_transactions (enrollment, txn_id, amount, mode, receipt_no, status, term, date)
         VALUES ($1, $2, $3, $4, $5, 'Paid', $6, $7);`,
        [
          enrollment,
          txnId,
          `₹${amountToCharge.toLocaleString("en-IN")}`,
          `${mode} (Demo)`,
          receiptNo,
          semesterLabel,
          todayIso,
        ]
      );
    }

    const stu = (campusStore.students || []).find(
      (s) => s.enrollment === enrollment
    );
    if (stu) stu.fee_status = "Paid";
    if (
      campusStore.studentProfile &&
      campusStore.studentProfile.enrollment === enrollment
    ) {
      campusStore.studentProfile.feeStatus = "Paid";
    }

    res.json({
      success: true,
      isDemo: true,
      message: `Demo Payment of ₹${amountToCharge.toLocaleString("en-IN")} confirmed (no real money charged).`,
      transaction: {
        txnId,
        receiptNo,
        date: new Date().toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        amountNumber: amountToCharge,
        amount: `₹${amountToCharge.toLocaleString("en-IN")}`,
        mode: `${mode} (Demo)`,
        status: "Paid",
        semester: semesterLabel,
        canDownloadReceipt: true,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentSettings = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const profile = await buildAuthenticatedStudentProfile(user);
    const preferences = getStudentNotificationSettings({
      userId: user.id,
      enrollment: profile.enrollment,
    });

    res.json({
      success: true,
      profile: {
        name: profile.name,
        enrollment: profile.enrollment,
        department: profile.department,
        semester: profile.semester,
        division: profile.division,
        email: profile.email,
      },
      preferences,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStudentSettings = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const { examAlerts, assignmentAlerts, feeAlerts } = req.body;
    if (
      typeof examAlerts !== "boolean" ||
      typeof assignmentAlerts !== "boolean" ||
      typeof feeAlerts !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "All notification preference values must be booleans.",
      });
    }

    const preferences = updateStudentNotificationSettings({
      userId: user.id,
      enrollment: user.enrollment,
      examAlerts,
      assignmentAlerts,
      feeAlerts,
    });

    res.json({
      success: true,
      message: "Notification preferences saved successfully.",
      preferences,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentLibrary = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const data = getStudentLibraryData(user.enrollment);
    res.json({
      success: true,
      enrollment: user.enrollment,
      ...data,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const reserveStudentBook = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const bookId = String(req.body.bookId || "").trim();
    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: "Book ID is required to reserve.",
      });
    }

    const result = reserveLibraryBookForStudent({
      enrollment: user.enrollment,
      bookId,
    });

    if (!result.success) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.message,
      });
    }

    const updated = getStudentLibraryData(user.enrollment);
    res.json({
      success: true,
      message: result.message,
      reservation: result.reservation,
      ...updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStudentNotices = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const [profile, mongoNotices] = await Promise.all([
      buildAuthenticatedStudentProfile(user),
      xBase.isMongoConnected
        ? Notice.find({})
            .lean()
            .sort({ createdAt: -1, noticeId: -1 })
            .catch((mErr) => {
              console.warn("MongoDB getStudentNotices error:", mErr.message);
              return [];
            })
        : Promise.resolve([]),
    ]);
    const semesterNum =
      parseInt(String(profile.semester || "").replace(/\D/g, ""), 10) || 5;
    const viewer = { role: "student", semesterNum };

    let rawNotices = mongoNotices || [];

    if (!rawNotices || rawNotices.length === 0) {
      rawNotices = campusStore.getNotices() || [];
    }

    const visibleRaw = rawNotices.filter((n) => doesNoticeMatchViewer(n, viewer));
    const bookmarkIds = getStudentNoticeBookmarkIds(user.enrollment);

    const notices = visibleRaw.map((n, idx) => {
      const nid = String(n.noticeId || n.refNo || n.id || n._id || idx + 1);
      const priority = n.priority || (n.isUrgent ? "High" : "Medium");
      const firstAtt =
        Array.isArray(n.attachments) && n.attachments.length > 0 ? n.attachments[0] : null;
      return {
        id: nid,
        noticeId: n.noticeId || nid,
        refNo: n.refNo || `CIRC-${idx + 1}`,
        title: n.title,
        category: n.category || "General",
        department: n.department || "General Administration",
        audience: normalizeNoticeAudience(n.audience || n.target) || "All",
        date:
          n.date ||
          (n.createdAt
            ? new Date(n.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : ""),
        priority,
        isImportant: priority === "High",
        isUrgent: Boolean(n.isUrgent || priority === "High"),
        description: n.description || "",
        attachments: Array.isArray(n.attachments) ? n.attachments : [],
        attachmentUrl: firstAtt?.fileUrl || "",
        attachmentName: firstAtt?.fileName || "",
        isStarred: bookmarkIds.has(nid),
      };
    });

    res.json({
      success: true,
      count: notices.length,
      notices,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleStudentNoticeBookmarkHandler = async (req, res) => {
  try {
    const user = req.user;
    if (!user || user.role !== "student" || !user.enrollment) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    const noticeId = decodeURIComponent(String(req.params.noticeId || "").trim());
    if (!noticeId) {
      return res.status(400).json({
        success: false,
        message: "Notice ID is required.",
      });
    }

    const result = toggleStudentNoticeBookmark({
      enrollment: user.enrollment,
      noticeId,
    });

    res.json({
      success: true,
      noticeId,
      isStarred: result.bookmarked,
      message: result.bookmarked
        ? "Notice bookmarked."
        : "Bookmark removed.",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
