import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { campusStore } from "../data/store.js";
import { xBase } from "../config/xbase.js";
import { Assignment, Notice, StudyMaterial } from "../db/mongoSchemas.js";
import {
  getTimetableForFaculty,
  getFacultyProfileExtras,
  upsertFacultyProfileExtras,
  createCourseStudyMaterial,
  getCourseStudyMaterialsByCourseCode,
  getCourseStudyMaterialsByFacultyOrCourses,
  getCourseStudyMaterialById,
  updateCourseStudyMaterial as updateSqliteCourseMaterial,
  deleteCourseStudyMaterial as deleteSqliteCourseMaterial,
  ALLOWED_FACULTY_SLOTS,
  getFacultySettingsPreferences,
  updateFacultySettingsPreferences,
} from "../db/studentPortalSqlite.js";
import { PRIVATE_MATERIALS_DIR, UPLOADS_DIR } from "../middleware/upload.js";
import { doesNoticeMatchViewer, normalizeNoticeAudience } from "./noticeController.js";

export const EVALUATION_COMPONENTS = [
  {
    id: "mid-sem",
    label: "Internal Mid-Semester Exam (Max 30)",
    componentName: "Internal Mid-Semester",
    maxMarks: 30,
  },
  {
    id: "cia-1",
    label: "Continuous Internal Assessment 1 (Max 20)",
    componentName: "CIA-1",
    maxMarks: 20,
  },
  {
    id: "cia-2",
    label: "Continuous Internal Assessment 2 (Max 20)",
    componentName: "CIA-2",
    maxMarks: 20,
  },
  {
    id: "practical",
    label: "Practical Termwork & Lab Viva (Max 30)",
    componentName: "Practical Termwork",
    maxMarks: 30,
  },
];

export function getLocalIsoDate(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeIsoDateValue(val) {
  if (!val) return "";
  if (val instanceof Date) return getLocalIsoDate(val);
  const str = String(val).trim();
  const m = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? str : getLocalIsoDate(parsed);
}

function resolveExamComponent(examIdOrName) {
  const clean = String(examIdOrName || "").trim().toLowerCase();
  if (!clean) return EVALUATION_COMPONENTS[0];
  return (
    EVALUATION_COMPONENTS.find(
      (c) =>
        c.id === clean ||
        c.componentName.toLowerCase() === clean ||
        c.label.toLowerCase() === clean
    ) || EVALUATION_COMPONENTS[0]
  );
}

function computeInternalGradeFromScore(score, maxMarks) {
  const pct = maxMarks > 0 ? (Number(score) / maxMarks) * 100 : 0;
  if (pct >= 85) return { grade: "AA", gp: 10, remarks: "Outstanding" };
  if (pct >= 75) return { grade: "AB", gp: 9, remarks: "Excellent" };
  if (pct >= 65) return { grade: "BB", gp: 8, remarks: "Good" };
  if (pct >= 55) return { grade: "BC", gp: 7, remarks: "Above Average" };
  if (pct >= 45) return { grade: "CC", gp: 6, remarks: "Average" };
  if (pct >= 40) return { grade: "CD", gp: 5, remarks: "Pass" };
  return { grade: "FF", gp: 0, remarks: "Needs Improvement" };
}

function resolveExistingUploadPath(fileUrlOrName) {
  const raw = String(fileUrlOrName || "").trim();
  if (!raw) return null;
  const baseName = path.basename(raw.split("?")[0]);
  if (!baseName) return null;
  const candidate = path.join(UPLOADS_DIR, baseName);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  return null;
}

function cleanupTempFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      // ignore cleanup error
    }
  }
}

function formatBytesLabel(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export async function buildAuthenticatedFacultyProfile(user) {
  const facId = String(user?.facultyId || user?.faculty_id || "").trim();
  const userEmail = String(user?.email || "").trim().toLowerCase();

  let row = null;
  if (xBase.isPostgresConnected) {
    try {
      const pgRes = await xBase.sql(
        `SELECT * FROM faculty
         WHERE ($1 <> '' AND lower(faculty_id) = lower($1))
            OR ($2 <> '' AND (lower(college_email) = lower($2) OR lower(email) = lower($2)))
         LIMIT 1;`,
        [facId, userEmail]
      );
      if (pgRes?.rows?.length > 0) {
        row = pgRes.rows[0];
      }
    } catch (err) {
      console.warn("PostgreSQL buildAuthenticatedFacultyProfile error:", err.message);
    }
  }

  if (!row && !xBase.isPostgresConnected) {
    row =
      (campusStore.faculty || []).find(
        (f) =>
          (facId && String(f.faculty_id || "").toLowerCase() === facId.toLowerCase()) ||
          (userEmail &&
            (String(f.college_email || "").toLowerCase() === userEmail ||
              String(f.email || "").toLowerCase() === userEmail))
      ) || null;
  }

  const resolvedFacId = String(row?.faculty_id || facId || user?.id || "").trim();
  const extras = getFacultyProfileExtras(resolvedFacId) || {};
  const expYears = row?.experience_years !== undefined && row?.experience_years !== null
    ? Number(row.experience_years)
    : 0;

  return {
    userId: user?.id || "",
    facultyId: resolvedFacId,
    name: row?.name || user?.name || "",
    designation: row?.designation || user?.designation || "",
    department: row?.department_name || user?.department || "",
    gtuCode: row?.gtu_recognition || "",
    gtuRecognition: row?.gtu_recognition || "",
    email: row?.college_email || user?.email || row?.email || "",
    personalEmail: row?.email || "",
    collegeEmail: row?.college_email || user?.email || "",
    mobile: row?.mobile || "",
    qualification: row?.qualifications || "",
    qualifications: row?.qualifications || "",
    specialization: row?.specialization || "",
    experienceYears: expYears,
    experience: expYears > 0 ? `${expYears} Years` : "",
    office: row?.office_location || "",
    officeLocation: row?.office_location || "",
    officeHours: extras.officeHours || "",
    subjects: extras.subjects || "",
    bio: extras.bio || "",
    publicationsCount:
      row?.publications_count !== undefined && row?.publications_count !== null
        ? Number(row.publications_count)
        : 0,
    patentsCount:
      row?.patents_count !== undefined && row?.patents_count !== null
        ? Number(row.patents_count)
        : 0,
    fundedGrants: extras.fundedGrants || "",
    memberships: extras.memberships || "",
  };
}

function doesCourseBelongToFaculty(course, profile) {
  const facId = String(profile?.facultyId || "").trim().toLowerCase();
  const facName = String(profile?.name || "").trim().toLowerCase();
  const cFacId = String(course?.faculty_id || course?.facultyId || "").trim().toLowerCase();
  const cFacName = String(course?.faculty_name || course?.faculty || "").trim().toLowerCase();

  if (facId && cFacId && facId === cFacId) return true;
  if (facName && cFacName && facName === cFacName) return true;
  return false;
}

async function getRawCourseByCode(code) {
  const cleanCode = String(code || "").trim();
  if (!cleanCode) return null;

  if (xBase.isPostgresConnected) {
    const pgRes = await xBase.sql(
      "SELECT * FROM courses WHERE lower(code) = lower($1) LIMIT 1;",
      [cleanCode]
    );
    return pgRes?.rows?.[0] || null;
  }

  return (
    (campusStore.courses || []).find(
      (c) => String(c.code || "").toLowerCase() === cleanCode.toLowerCase()
    ) || null
  );
}

async function getEnrolledStudentsForCourse(course) {
  const deptName = String(course?.department_name || course?.department || "").trim();
  const semNum = Number(course?.semester || course?.rawSemester) || 0;
  const code = String(course?.code || "").trim();

  if (xBase.isPostgresConnected) {
    const pgRes = await xBase.sql(
      `SELECT DISTINCT s.id, s.enrollment, s.name, s.department_name, s.semester, s.cumulative_attendance, s.batch
       FROM students s
       LEFT JOIN course_enrollments ce
         ON ce.student_enrollment = s.enrollment AND lower(ce.course_code) = lower($3)
       WHERE ce.student_enrollment IS NOT NULL
          OR (
            lower($1) = 'common' AND ($2 = 0 OR s.semester = $2)
          )
          OR (
            $1 <> '' AND lower(s.department_name) = lower($1) AND ($2 = 0 OR s.semester = $2)
          )
       ORDER BY s.enrollment ASC;`,
      [deptName, semNum, code]
    );
    return pgRes?.rows || [];
  }

  return (campusStore.students || []).filter((s) => {
    const sDept = String(s.department_name || "").toLowerCase();
    const matchDept = deptName.toLowerCase() === "common" || sDept === deptName.toLowerCase();
    const matchSem = !semNum || Number(s.semester) === semNum;
    return matchDept && matchSem;
  });
}

async function getAssignedCoursesForFaculty(profile) {
  const facId = String(profile?.facultyId || "").trim();
  const facName = String(profile?.name || "").trim();

  let rawCourses = [];
  if (xBase.isPostgresConnected) {
    try {
      const pgRes = await xBase.sql(
        `SELECT * FROM courses
         WHERE ($1 <> '' AND faculty_id IS NOT NULL AND lower(faculty_id) = lower($1))
            OR ($2 <> '' AND faculty_name IS NOT NULL AND lower(faculty_name) = lower($2))
         ORDER BY id ASC;`,
        [facId, facName]
      );
      rawCourses = pgRes?.rows || [];
    } catch (err) {
      console.warn("PostgreSQL getAssignedCoursesForFaculty error:", err.message);
      rawCourses = [];
    }
  } else {
    rawCourses = (campusStore.courses || []).filter((c) =>
      doesCourseBelongToFaculty(c, profile)
    );
  }

  const rosters = await Promise.all(
    rawCourses.map((c) => getEnrolledStudentsForCourse(c))
  );

  const enriched = [];
  for (let idx = 0; idx < rawCourses.length; idx += 1) {
    const c = rawCourses[idx];
    const enrolledStudents = rosters[idx] || [];
    const studentsCount = enrolledStudents.length;
    const avgAttendance =
      studentsCount > 0
        ? Math.round(
            enrolledStudents.reduce(
              (sum, st) => sum + (Number(st.cumulative_attendance) || 0),
              0
            ) / studentsCount
          )
        : 0;

    const lecturesTaken = Number(c.completed_lectures ?? c.lecturesTaken) || 0;
    const totalLectures = Number(c.total_lectures ?? c.totalLectures) || 0;
    const progress =
      totalLectures > 0
        ? Math.min(100, Math.round((lecturesTaken / totalLectures) * 100))
        : Number(c.progress_pct ?? c.progress) || 0;

    const rawSchedule = String(c.schedule || "");
    const parsedTime = rawSchedule.includes("(")
      ? rawSchedule.split("(")[1]?.replace(")", "").trim() || ""
      : String(c.time || "");
    const parsedDays = rawSchedule.includes("(")
      ? rawSchedule.split("(")[0].trim()
      : rawSchedule;

    const courseObj = {
      id: c.id || c.code,
      code: c.code,
      shortCode: c.short_name || c.shortCode || String(c.code || "").slice(-3),
      name: c.name,
      semesterNumber: Number(c.semester) || 0,
      semester: c.semester
        ? `Semester ${c.semester}${c.department_name ? ` (${c.department_name})` : ""}`
        : c.department_name || "",
      department: c.department_name || c.department || "",
      department_name: c.department_name || c.department || "",
      students: studentsCount,
      schedule: parsedDays,
      time: parsedTime,
      room: c.room || "",
      credits: Number(c.credits) || 0,
      progress,
      lecturesTaken,
      totalLectures,
      avgAttendance,
    };
    Object.defineProperty(courseObj, "_enrolledRoster", {
      value: enrolledStudents,
      enumerable: false,
      configurable: true,
    });
    enriched.push(courseObj);
  }

  return enriched;
}

async function assertFacultyOwnsCourse(profile, code) {
  const rawCourse = await getRawCourseByCode(code);
  if (!rawCourse) {
    return { errorStatus: 404, message: `Course "${code}" not found.` };
  }
  if (!doesCourseBelongToFaculty(rawCourse, profile)) {
    return {
      errorStatus: 403,
      message: "Forbidden: You can only view or modify your own assigned courses.",
    };
  }
  return { course: rawCourse };
}

function getWeekdayTokens(date = new Date()) {
  const full = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
  const short = full.slice(0, 3).toLowerCase();
  return { full, short };
}

function computeTeachingMetrics(courses, uniqueStudentCount) {
  const activeCourses = courses.length;
  const totalStudents = uniqueStudentCount;
  const lecturesTaken = courses.reduce((sum, c) => sum + (Number(c.lecturesTaken) || 0), 0);
  const avgAttendance =
    activeCourses > 0
      ? Math.round(
          courses.reduce((sum, c) => sum + (Number(c.avgAttendance) || 0), 0) / activeCourses
        )
      : 0;
  return { activeCourses, totalStudents, lecturesTaken, avgAttendance };
}

// =============================================================================
// 1. FACULTY DASHBOARD & PROFILE
// =============================================================================

export const getFacultyDashboard = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);

    const [assignedCourses, mongoAssignments] = await Promise.all([
      getAssignedCoursesForFaculty(profile),
      xBase.isMongoConnected
        ? Assignment.find()
            .lean()
            .sort({ createdAt: -1 })
            .catch(() => [])
        : Promise.resolve(campusStore.getAssignments() || []),
    ]);

    // Unique enrolled students across assigned courses (reuse prefetched rosters)
    const studentMap = new Map();
    for (const c of assignedCourses) {
      const roster = Array.isArray(c._enrolledRoster)
        ? c._enrolledRoster
        : await getEnrolledStudentsForCourse(c);
      for (const s of roster) {
        studentMap.set(String(s.enrollment), s);
      }
    }
    const uniqueStudents = Array.from(studentMap.values());
    const enrolledStudentsCount = uniqueStudents.length;

    // Today's attendance across assigned courses (or 0 if none recorded today)
    const todayIso = getLocalIsoDate();
    const assignedCodeSet = new Set(
      assignedCourses.map((c) => String(c.code || "").trim().toLowerCase())
    );
    let todayAttendancePercentage = 0;

    if (xBase.isPostgresConnected && assignedCodeSet.size > 0) {
      try {
        const codes = assignedCourses.map((c) => String(c.code));
        const attRes = await xBase.sql(
          `SELECT status FROM attendance_records
           WHERE session_date = $1 AND course_code = ANY($2::text[]);`,
          [todayIso, codes]
        );
        const rows = attRes?.rows || [];
        if (rows.length > 0) {
          const present = rows.filter(
            (r) => String(r.status || "").toLowerCase() === "present"
          ).length;
          todayAttendancePercentage = Math.round((present / rows.length) * 100);
        }
      } catch (err) {
        console.warn("PostgreSQL today attendance query error:", err.message);
      }
    }

    // Pending assignment submissions across faculty's assigned courses
    const assignments = Array.isArray(mongoAssignments)
      ? mongoAssignments
      : campusStore.getAssignments() || [];

    const assignedCourseNames = new Set(
      assignedCourses.map((c) => String(c.name || "").trim().toLowerCase())
    );
    const facultyAssignments = assignments.filter((a) => {
      const code = String(a.courseCode || "").trim().toLowerCase();
      const subj = String(a.course || a.subject || "").trim().toLowerCase();
      return (code && assignedCodeSet.has(code)) || (subj && assignedCourseNames.has(subj));
    });

    let pendingSubmissionsCount = 0;
    const pendingEvaluations = [];
    for (const a of facultyAssignments) {
      const subs = Array.isArray(a.submissions)
        ? a.submissions
        : Array.isArray(a.submissionsList)
          ? a.submissionsList
          : [];
      for (const s of subs) {
        if (String(s.status || "").toLowerCase() === "submitted") {
          pendingSubmissionsCount += 1;
          pendingEvaluations.push({
            assignmentId: a.assignmentId || String(a._id || a.id),
            title: a.title,
            course: a.course || a.subject || "",
            studentEnrollment: s.studentEnrollment || s.roll || "",
            studentName: s.studentName || s.name || "",
          });
        }
      }
    }

    // Today's teaching schedule from unified student_timetable table
    const { full: todayWeekday } = getWeekdayTokens();
    const todaySlots = getTimetableForFaculty({
      facultyId: profile.facultyId,
      facultyName: profile.name,
      weekday: todayWeekday,
    });
    const upcomingLectures = todaySlots.map((slot) => ({
      id: slot.id,
      day: slot.weekday,
      time: slot.time,
      startMinutes: slot.startMinutes,
      endMinutes: slot.endMinutes,
      subject: slot.code ? `${slot.subject} (${slot.code})` : slot.subject,
      room: `${slot.room} · ${slot.department} Sem ${slot.semester}`,
    }));

    // Faculty circulars from MongoDB Notice
    let notices = [];
    if (xBase.isMongoConnected) {
      try {
        const rawNotices = await Notice.find({
          target: { $in: ["all", "faculty"] },
        })
          .sort({ createdAt: -1 })
          .limit(5)
          .lean();
        notices = rawNotices.map((n) => ({
          id: n.noticeId || String(n._id),
          title: n.title,
          date: n.date || "",
          category: n.category || "Circular",
          priority: n.priority || "Medium",
        }));
      } catch {
        notices = [];
      }
    }

    res.json({
      success: true,
      dashboard: {
        profile,
        stats: {
          assignedCourses: assignedCourses.length,
          studentsEnrolled: enrolledStudentsCount,
          todayAttendancePercentage,
          pendingSubmissions: pendingSubmissionsCount,
        },
        assignedCourses,
        pendingEvaluations,
        upcomingLectures,
        notices,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFacultyProfile = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const assignedCourses = await getAssignedCoursesForFaculty(profile);

    const studentSet = new Set();
    for (const c of assignedCourses) {
      const roster = Array.isArray(c._enrolledRoster)
        ? c._enrolledRoster
        : await getEnrolledStudentsForCourse(c);
      for (const s of roster) {
        studentSet.add(String(s.enrollment));
      }
    }
    const metrics = computeTeachingMetrics(assignedCourses, studentSet.size);

    res.json({
      success: true,
      profile: {
        ...profile,
        subjects:
          profile.subjects ||
          assignedCourses.map((c) => `${c.name} (${c.code})`).join(", "),
      },
      metrics,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFacultyProfile = async (req, res) => {
  try {
    const current = await buildAuthenticatedFacultyProfile(req.user);
    const {
      name,
      mobile,
      specialization,
      office,
      officeLocation,
      officeHours,
      bio,
    } = req.body;

    const cleanName = String(name ?? "").trim();
    const cleanMobile = String(mobile ?? "").trim();
    const mobileDigits = cleanMobile.replace(/\D/g, "");
    const cleanSpec = String(specialization ?? "").trim();
    const cleanOffice = String(office ?? officeLocation ?? "").trim();
    const cleanHours = String(officeHours ?? "").trim();
    const cleanBio = String(bio ?? "").trim();

    if (cleanName.length < 2 || cleanName.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 120 characters.",
      });
    }
    if (
      !cleanMobile ||
      !/^\+?[0-9][0-9\s-]{8,17}$/.test(cleanMobile) ||
      mobileDigits.length < 10 ||
      mobileDigits.length > 13
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10 to 13 digit mobile number.",
      });
    }
    if (cleanSpec.length < 2 || cleanSpec.length > 250) {
      return res.status(400).json({
        success: false,
        message: "Specialization must be between 2 and 250 characters.",
      });
    }
    if (cleanOffice.length < 2 || cleanOffice.length > 200) {
      return res.status(400).json({
        success: false,
        message: "Office location must be between 2 and 200 characters.",
      });
    }

    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `UPDATE faculty
         SET name = $1,
             mobile = $2,
             specialization = $3,
             office_location = $4
         WHERE lower(faculty_id) = lower($5)
            OR ($6 <> '' AND (lower(college_email) = lower($6) OR lower(email) = lower($6)));`,
        [cleanName, cleanMobile, cleanSpec, cleanOffice, current.facultyId, current.collegeEmail]
      );

      await xBase.sql(
        `UPDATE users
         SET name = $1
         WHERE id = $2 OR lower(faculty_id) = lower($3);`,
        [cleanName, req.user.id, current.facultyId]
      );
    }

    upsertFacultyProfileExtras(current.facultyId, {
      officeHours: cleanHours,
      bio: cleanBio,
    });

    const facIdx = (campusStore.faculty || []).findIndex(
      (f) => String(f.faculty_id || "").toLowerCase() === current.facultyId.toLowerCase()
    );
    if (facIdx !== -1) {
      campusStore.faculty[facIdx] = {
        ...campusStore.faculty[facIdx],
        name: cleanName,
        mobile: cleanMobile,
        specialization: cleanSpec,
        office_location: cleanOffice,
      };
    }

    const userIdx = (campusStore.users || []).findIndex((u) => u.id === req.user.id);
    if (userIdx !== -1) {
      campusStore.users[userIdx] = {
        ...campusStore.users[userIdx],
        name: cleanName,
      };
    }

    const updatedProfile = await buildAuthenticatedFacultyProfile({
      ...req.user,
      name: cleanName,
    });

    const assignedCourses = await getAssignedCoursesForFaculty(updatedProfile);
    const studentSet = new Set();
    for (const c of assignedCourses) {
      const roster = Array.isArray(c._enrolledRoster)
        ? c._enrolledRoster
        : await getEnrolledStudentsForCourse(c);
      for (const s of roster) {
        studentSet.add(String(s.enrollment));
      }
    }
    const metrics = computeTeachingMetrics(assignedCourses, studentSet.size);

    res.json({
      success: true,
      message: "Faculty profile updated successfully.",
      profile: {
        ...updatedProfile,
        subjects:
          updatedProfile.subjects ||
          assignedCourses.map((c) => `${c.name} (${c.code})`).join(", "),
      },
      metrics,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 2. ASSIGNED COURSES & COURSE NOTES
// =============================================================================

export const getFacultyFilterOptions = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const assignedCourses = await getAssignedCoursesForFaculty(profile);

    const courses = assignedCourses.map((c) => ({
      id: String(c.code),
      code: String(c.code),
      name: c.name,
      department: c.department || "",
      semesterNumber: Number(c.semesterNumber) || 0,
      semesterLabel: c.semesterNumber ? `Semester ${c.semesterNumber}` : c.semester || "",
      studentsCount: Number(c.students) || 0,
    }));

    const semMap = new Map();
    const deptSet = new Set();
    for (const c of courses) {
      if (c.semesterNumber > 0) {
        semMap.set(String(c.semesterNumber), {
          id: String(c.semesterNumber),
          value: c.semesterNumber,
          label: `Semester ${c.semesterNumber}`,
        });
      }
      if (c.department) deptSet.add(c.department);
    }

    const semesters = Array.from(semMap.values()).sort((a, b) => a.value - b.value);
    const departments = Array.from(deptSet).map((d) => ({ id: d, label: d }));

    res.json({
      success: true,
      faculty: {
        facultyId: profile.facultyId,
        name: profile.name,
        designation: profile.designation,
        department: profile.department,
      },
      courses,
      semesters,
      departments,
      exams: EVALUATION_COMPONENTS.map(({ id, label, componentName, maxMarks }) => ({
        id,
        label,
        componentName,
        maxMarks,
      })),
      todayLocalDate: getLocalIsoDate(),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFacultyCourses = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const courses = await getAssignedCoursesForFaculty(profile);
    res.json({ success: true, count: courses.length, courses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const rejectCourseAllocationByFaculty = (req, res) => {
  return res.status(403).json({
    success: false,
    message: "Forbidden: Only administrators can allocate courses.",
  });
};

export const rejectCourseDeletionByFaculty = (req, res) => {
  return res.status(403).json({
    success: false,
    message: "Forbidden: Only administrators can delete courses.",
  });
};

export const updateFacultyCourse = async (req, res) => {
  try {
    const { code } = req.params;
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const ownership = await assertFacultyOwnsCourse(profile, code);
    if (ownership.errorStatus) {
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    const { name, schedule, time, room, credits } = req.body;
    const cleanName = String(name ?? ownership.course.name ?? "").trim();
    if (!cleanName) {
      return res.status(400).json({
        success: false,
        message: "Course title cannot be empty.",
      });
    }

    const parsedCredits = credits !== undefined ? Number(credits) : Number(ownership.course.credits || 0);
    if (!Number.isFinite(parsedCredits) || parsedCredits < 0 || parsedCredits > 12) {
      return res.status(400).json({
        success: false,
        message: "Credits must be a valid number between 0 and 12.",
      });
    }

    const cleanSchedule = String(schedule ?? "").trim();
    const cleanTime = String(time ?? "").trim();
    const combinedSchedule =
      cleanSchedule && cleanTime
        ? `${cleanSchedule} (${cleanTime})`
        : cleanSchedule || ownership.course.schedule || "";
    const cleanRoom = String(room ?? ownership.course.room ?? "").trim();

    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `UPDATE courses
         SET name = $1,
             schedule = $2,
             room = $3,
             credits = $4
         WHERE lower(code) = lower($5)
           AND (($6 <> '' AND lower(faculty_id) = lower($6)) OR ($7 <> '' AND lower(faculty_name) = lower($7)));`,
        [
          cleanName,
          combinedSchedule,
          cleanRoom,
          parsedCredits,
          code,
          profile.facultyId,
          profile.name,
        ]
      );
    }

    campusStore.updateCourse(code, {
      name: cleanName,
      schedule: combinedSchedule,
      room: cleanRoom,
      credits: parsedCredits,
    });

    const refreshed = (await getAssignedCoursesForFaculty(profile)).find(
      (c) => String(c.code).toLowerCase() === String(code).toLowerCase()
    );

    res.json({
      success: true,
      message: `Course ${code} updated successfully.`,
      course: refreshed || ownership.course,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCourseStudents = async (req, res) => {
  try {
    const { code } = req.params;
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const ownership = await assertFacultyOwnsCourse(profile, code);
    if (ownership.errorStatus) {
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    const rawStudents = await getEnrolledStudentsForCourse(ownership.course);
    const marksByEnrollment = new Map();

    if (xBase.isPostgresConnected && rawStudents.length > 0) {
      try {
        const mRes = await xBase.sql(
          `SELECT enrollment, marks, max_marks
           FROM faculty_evaluation_marks
           WHERE lower(course_code) = lower($1);`,
          [ownership.course.code]
        );
        for (const r of mRes?.rows || []) {
          marksByEnrollment.set(String(r.enrollment), `${r.marks}/${r.max_marks}`);
        }
      } catch (err) {
        console.warn("PostgreSQL course students marks lookup warning:", err.message);
      }
    }

    const students = rawStudents.map((s) => {
      const attPct = Number(s.cumulative_attendance) || 0;
      return {
        roll: s.enrollment,
        name: s.name,
        department: s.department_name || "",
        semester: s.semester || 0,
        attendance: `${Math.round(attPct)}%`,
        internalMarks: marksByEnrollment.get(String(s.enrollment)) || "-",
        status: attPct >= 75 ? "Good" : "Warning",
      };
    });

    res.json({
      success: true,
      courseCode: ownership.course.code,
      count: students.length,
      students,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCourseMaterialsForFaculty = async (req, res) => {
  try {
    const { code } = req.params;
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const ownership = await assertFacultyOwnsCourse(profile, code);
    if (ownership.errorStatus) {
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    const materials = getCourseStudyMaterialsByCourseCode(ownership.course.code);
    res.json({ success: true, count: materials.length, materials });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const uploadCourseMaterial = async (req, res) => {
  try {
    const courseCodeParam = req.params.code || req.body?.courseCode;
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const ownership = await assertFacultyOwnsCourse(profile, courseCodeParam);
    if (ownership.errorStatus) {
      cleanupTempFile(req.file);
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    const cleanTitle = String(req.body?.title ?? "").trim();
    if (!cleanTitle || cleanTitle.length > 160) {
      cleanupTempFile(req.file);
      return res.status(400).json({
        success: false,
        message: "Material title is required (maximum 160 characters).",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please attach a file (PDF, PPT, PPTX, DOCX, XLSX, or ZIP, max 20 MB).",
      });
    }

    const category = String(req.body?.type || req.body?.category || "Lecture Notes").trim();
    const materialId = `mat_${Date.now()}_${Math.round(Math.random() * 1000)}`;
    const sizeLabel = formatBytesLabel(req.file.size);

    const saved = createCourseStudyMaterial({
      materialId,
      courseCode: ownership.course.code,
      courseName: ownership.course.name,
      title: cleanTitle,
      category,
      originalFilename: req.file.originalname,
      storedFilename: req.file.filename,
      mimeType: req.file.mimetype,
      fileSizeBytes: req.file.size,
      fileSizeLabel: sizeLabel,
      uploadedByFacultyId: profile.facultyId,
      uploadedByName: profile.name,
    });

    if (xBase.isMongoConnected) {
      try {
        await StudyMaterial.create({
          materialId,
          courseCode: ownership.course.code,
          subject: ownership.course.name,
          course: ownership.course.name,
          resourceType: category,
          type: category,
          format: saved.format,
          title: cleanTitle,
          fileUrl: `/api/student/courses/${encodeURIComponent(ownership.course.code)}/materials/${encodeURIComponent(materialId)}/download`,
          fileSize: sizeLabel,
          size: sizeLabel,
          uploaded: saved.uploaded,
          uploadedBy: profile.name,
        });
      } catch (mErr) {
        console.warn("MongoDB uploadCourseMaterial sync warning:", mErr.message);
      }
    }

    campusStore.addStudyMaterial({
      id: materialId,
      materialId,
      courseCode: ownership.course.code,
      title: cleanTitle,
      course: ownership.course.name,
      type: category,
      format: saved.format,
      size: sizeLabel,
      uploaded: saved.uploaded,
    });

    res.status(201).json({
      success: true,
      message: `Study material "${cleanTitle}" uploaded for ${ownership.course.name} (${ownership.course.code}).`,
      material: saved,
    });
  } catch (error) {
    cleanupTempFile(req.file);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 3. CLASSROOM ATTENDANCE (Scoped to faculty's assigned courses & students)
// =============================================================================

async function resolveOwnedCourseFromSubject(profile, subjectOrCode) {
  const courses = await getAssignedCoursesForFaculty(profile);
  const str = String(subjectOrCode || "").trim();
  const codeMatch = str.match(/\(([^)]+)\)/);
  const extractedCode = codeMatch ? codeMatch[1].trim().toLowerCase() : "";
  const lowerStr = str.toLowerCase();

  if (!str) {
    return { matched: courses[0] || null, courses };
  }

  const owned = courses.find(
    (c) =>
      String(c.code || "").toLowerCase() === lowerStr ||
      (extractedCode && String(c.code || "").toLowerCase() === extractedCode) ||
      String(c.name || "").toLowerCase() === lowerStr
  );
  if (owned) return { matched: owned, courses };

  // Check if that course exists under another faculty -> 403
  const candidate = await getRawCourseByCode(extractedCode || str);
  if (candidate && !doesCourseBelongToFaculty(candidate, profile)) {
    return {
      errorStatus: 403,
      message: "Forbidden: You can only view or update attendance for your own assigned courses.",
    };
  }

  return { matched: null, courses };
}

export const getAttendanceRoster = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { courseCode, subject, date } = req.query;
    const todayLocal = getLocalIsoDate();
    const queryDate = String(date || todayLocal).trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(queryDate)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid lecture date (YYYY-MM-DD).",
      });
    }
    if (queryDate > todayLocal) {
      return res.status(400).json({
        success: false,
        message: "Attendance cannot be viewed or marked for future dates.",
      });
    }

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || subject);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }

    const targetCourse = scope.matched;
    if (!targetCourse) {
      return res.json({
        success: true,
        count: 0,
        roster: [],
        date: queryDate,
        courseCode: "",
        courseName: "",
        alreadyRecorded: false,
      });
    }

    const students = await getEnrolledStudentsForCourse(targetCourse);
    const recordsByStudent = new Map();

    if (xBase.isPostgresConnected) {
      try {
        const attRes = await xBase.sql(
          `SELECT student_enrollment, session_date, status
           FROM attendance_records
           WHERE lower(course_code) = lower($1);`,
          [targetCourse.code]
        );
        for (const row of attRes?.rows || []) {
          const enr = String(row.student_enrollment);
          if (!recordsByStudent.has(enr)) recordsByStudent.set(enr, []);
          recordsByStudent.get(enr).push({
            date: normalizeIsoDateValue(row.session_date),
            status: row.status,
          });
        }
      } catch (err) {
        console.warn("PostgreSQL attendance map fallback:", err.message);
      }
    } else {
      const storeRows = campusStore.getAttendanceRecords({ course_code: targetCourse.code });
      for (const row of storeRows) {
        const enr = String(row.student_enrollment);
        if (!recordsByStudent.has(enr)) recordsByStudent.set(enr, []);
        recordsByStudent.get(enr).push({
          date: normalizeIsoDateValue(row.session_date),
          status: row.status,
        });
      }
    }

    let alreadyRecorded = false;
    const roster = students.map((s) => {
      const stuRows = recordsByStudent.get(String(s.enrollment)) || [];
      const savedOnDate = stuRows.find((r) => r.date === queryDate);
      if (savedOnDate) alreadyRecorded = true;

      // Exclude queryDate from prior counts so live preview and re-saving never double-count a lecture
      const otherRows = stuRows.filter((r) => r.date !== queryDate);
      const priorHeld = otherRows.length;
      const priorAttended = otherRows.filter(
        (r) => String(r.status || "").toLowerCase() === "present"
      ).length;

      return {
        id: s.id || s.enrollment,
        roll: s.enrollment,
        name: s.name,
        priorHeld,
        priorAttended,
        savedStatus: savedOnDate ? savedOnDate.status : null,
        status: savedOnDate ? savedOnDate.status : "Present",
      };
    });

    res.json({
      success: true,
      count: roster.length,
      roster,
      date: queryDate,
      courseCode: targetCourse.code,
      courseName: targetCourse.name,
      alreadyRecorded,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const saveAttendanceRecords = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { courseCode, subject, date, attendance } = req.body;
    const todayLocal = getLocalIsoDate();
    const sessionDate = String(date || todayLocal).trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance date format.",
      });
    }
    if (sessionDate > todayLocal) {
      return res.status(400).json({
        success: false,
        message: "Attendance cannot be saved for future dates.",
      });
    }

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || subject);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }
    if (!scope.matched) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: No matching assigned course found for attendance.",
      });
    }

    const enrolled = await getEnrolledStudentsForCourse(scope.matched);
    const allowedEnrollmentMap = new Map(
      enrolled.map((s) => [String(s.enrollment), s])
    );

    const recordsToSave = [];
    if (attendance && typeof attendance === "object") {
      for (const [enrollment, status] of Object.entries(attendance)) {
        const stu = allowedEnrollmentMap.get(String(enrollment));
        if (!stu) continue;
        recordsToSave.push({
          course_code: scope.matched.code,
          course_name: scope.matched.name,
          student_enrollment: stu.enrollment,
          student_name: stu.name,
          session_date: sessionDate,
          status: status === "Absent" ? "Absent" : "Present",
          marked_by_faculty: profile.name,
        });
      }
    }

    if (recordsToSave.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid enrolled students found in attendance submission.",
      });
    }

    if (xBase.isPostgresConnected) {
      for (const rec of recordsToSave) {
        await xBase.sql(
          `DELETE FROM attendance_records
           WHERE student_enrollment = $1 AND session_date = $2 AND lower(course_code) = lower($3);`,
          [rec.student_enrollment, rec.session_date, rec.course_code]
        );
        await xBase.sql(
          `INSERT INTO attendance_records
             (course_code, course_name, student_enrollment, student_name, session_date, status, marked_by_faculty)
           VALUES ($1, $2, $3, $4, $5, $6, $7);`,
          [
            rec.course_code,
            rec.course_name,
            rec.student_enrollment,
            rec.student_name,
            rec.session_date,
            rec.status,
            rec.marked_by_faculty,
          ]
        );
      }
    }

    // Deduplicate in-memory store for same student/course/date cleanly
    campusStore.attendanceRecords = (campusStore.attendanceRecords || []).filter(
      (r) =>
        !(
          String(r.session_date) === sessionDate &&
          String(r.course_code || "").toLowerCase() === String(scope.matched.code).toLowerCase() &&
          allowedEnrollmentMap.has(String(r.student_enrollment))
        )
    );
    campusStore.saveAttendanceSession(recordsToSave);

    const presentCount = recordsToSave.filter((r) => r.status === "Present").length;
    const absentCount = recordsToSave.length - presentCount;

    res.json({
      success: true,
      message: `Saved attendance for ${scope.matched.name} (${scope.matched.code}) on ${sessionDate}: ${presentCount} Present, ${absentCount} Absent.`,
      savedCount: recordsToSave.length,
      presentCount,
      absentCount,
      date: sessionDate,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAttendanceSession = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { date, courseCode, subject } = req.query;
    const sessionDate = String(date || getLocalIsoDate()).trim();

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || subject);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }
    if (!scope.matched) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: No matching assigned course found.",
      });
    }

    if (xBase.isPostgresConnected) {
      await xBase.sql(
        `DELETE FROM attendance_records
         WHERE session_date = $1 AND lower(course_code) = lower($2);`,
        [sessionDate, scope.matched.code]
      );
    }

    campusStore.deleteAttendanceSession(scope.matched.code, sessionDate);

    res.json({
      success: true,
      message: `Attendance register for ${sessionDate} cleared successfully.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 4. STUDENT EVALUATION MARKS (Scoped to faculty's assigned courses & students)
// =============================================================================

export const getStudentMarks = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { courseCode, course, examId, exam } = req.query;
    const examInfo = resolveExamComponent(examId || exam);

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || course);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }

    const targetCourse = scope.matched;
    if (!targetCourse) {
      return res.json({
        success: true,
        count: 0,
        marks: [],
        semester: 0,
        courseCode: "",
        courseName: "",
        examId: examInfo.id,
        component: examInfo.componentName,
        maxMarks: examInfo.maxMarks,
      });
    }

    const students = await getEnrolledStudentsForCourse(targetCourse);
    const marksMap = {};
    if (xBase.isPostgresConnected) {
      const mRes = await xBase.sql(
        `SELECT enrollment, marks, max_marks, grade, gp, remarks
         FROM faculty_evaluation_marks
         WHERE lower(course_code) = lower($1) AND component = $2;`,
        [targetCourse.code, examInfo.componentName]
      );
      for (const row of mRes?.rows || []) {
        marksMap[row.enrollment] = row;
      }
    } else {
      const storeRows = campusStore.getEvaluationMarks({
        course: targetCourse.code,
        component: examInfo.componentName,
      });
      for (const row of storeRows) {
        marksMap[row.enrollment] = row;
      }
    }

    const marksRoster = students.map((s) => {
      const existing = marksMap[s.enrollment];
      if (!existing || existing.marks === null || existing.marks === undefined) {
        return {
          roll: s.enrollment,
          name: s.name,
          marks: "",
          maxMarks: examInfo.maxMarks,
          grade: "",
          gp: null,
          remarks: "",
        };
      }
      const marksVal = Number(existing.marks);
      const gradeInfo = computeInternalGradeFromScore(marksVal, examInfo.maxMarks);
      return {
        roll: s.enrollment,
        name: s.name,
        marks: marksVal,
        maxMarks: Number(existing.max_marks) || examInfo.maxMarks,
        grade: existing.grade || gradeInfo.grade,
        gp: existing.gp !== undefined && existing.gp !== null ? Number(existing.gp) : gradeInfo.gp,
        remarks: existing.remarks || gradeInfo.remarks,
      };
    });

    res.json({
      success: true,
      count: marksRoster.length,
      marks: marksRoster,
      semester: targetCourse.semesterNumber,
      courseCode: targetCourse.code,
      courseName: targetCourse.name,
      examId: examInfo.id,
      component: examInfo.componentName,
      maxMarks: examInfo.maxMarks,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const saveStudentMarks = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { courseCode, course, examId, exam, marksList } = req.body;
    const examInfo = resolveExamComponent(examId || exam);

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || course);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }
    if (!scope.matched) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only update marks for your own assigned courses.",
      });
    }

    if (!Array.isArray(marksList) || marksList.length === 0) {
      return res.status(400).json({ success: false, message: "No marks data provided." });
    }

    const enrolled = await getEnrolledStudentsForCourse(scope.matched);
    const allowedMap = new Map(enrolled.map((s) => [String(s.enrollment), s]));

    const itemsToSave = [];
    const enrollmentsToClear = [];

    for (const item of marksList) {
      const enr = String(item.roll || item.enrollment || "").trim();
      const stu = allowedMap.get(enr);
      if (!stu) {
        return res.status(403).json({
          success: false,
          message: `Forbidden: Student ${enr} is not enrolled in course ${scope.matched.code}.`,
        });
      }

      if (item.marks === "" || item.marks === null || item.marks === undefined) {
        enrollmentsToClear.push(stu.enrollment);
        continue;
      }

      const numericScore = Number(item.marks);
      if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > examInfo.maxMarks) {
        return res.status(400).json({
          success: false,
          message: `Marks for ${stu.name} (${stu.enrollment}) must be between 0 and ${examInfo.maxMarks}.`,
        });
      }

      const gradeInfo = computeInternalGradeFromScore(numericScore, examInfo.maxMarks);
      itemsToSave.push({
        enrollment: stu.enrollment,
        student_name: stu.name,
        course_code: scope.matched.code,
        course_name: scope.matched.name,
        semester: scope.matched.semesterNumber || 5,
        component: examInfo.componentName,
        marks: numericScore,
        max_marks: examInfo.maxMarks,
        grade: gradeInfo.grade,
        gp: gradeInfo.gp,
        remarks: String(item.remarks || gradeInfo.remarks || "").trim(),
      });
    }

    if (xBase.isPostgresConnected) {
      for (const clrEnr of enrollmentsToClear) {
        await xBase.sql(
          `DELETE FROM faculty_evaluation_marks
           WHERE enrollment = $1 AND lower(course_code) = lower($2) AND component = $3;`,
          [clrEnr, scope.matched.code, examInfo.componentName]
        );
      }
      for (const it of itemsToSave) {
        await xBase.sql(
          `INSERT INTO faculty_evaluation_marks
             (enrollment, student_name, course_code, course_name, semester, component, marks, max_marks, grade, gp, remarks)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (enrollment, course_code, component) DO UPDATE
           SET marks = EXCLUDED.marks,
               max_marks = EXCLUDED.max_marks,
               grade = EXCLUDED.grade,
               gp = EXCLUDED.gp,
               remarks = EXCLUDED.remarks,
               updated_at = CURRENT_TIMESTAMP;`,
          [
            it.enrollment,
            it.student_name,
            it.course_code,
            it.course_name,
            it.semester,
            it.component,
            it.marks,
            it.max_marks,
            it.grade,
            it.gp,
            it.remarks,
          ]
        );
      }
    }

    for (const clrEnr of enrollmentsToClear) {
      campusStore.resetEvaluationMarks({
        enrollment: clrEnr,
        course_code: scope.matched.code,
        component: examInfo.componentName,
      });
    }
    campusStore.saveEvaluationMarks(itemsToSave);

    res.json({
      success: true,
      message: `Saved internal evaluation marks (${itemsToSave.length} graded) for ${scope.matched.name} (${scope.matched.code}).`,
      savedCount: itemsToSave.length,
      clearedCount: enrollmentsToClear.length,
      component: examInfo.componentName,
      maxMarks: examInfo.maxMarks,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resetStudentMarks = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { courseCode, course, examId, exam, enrollment } = req.query;
    const examInfo = resolveExamComponent(examId || exam);

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || course);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }
    if (!scope.matched) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: No matching assigned course found.",
      });
    }

    if (xBase.isPostgresConnected) {
      if (enrollment) {
        await xBase.sql(
          "DELETE FROM faculty_evaluation_marks WHERE lower(course_code) = lower($1) AND enrollment = $2;",
          [scope.matched.code, enrollment]
        );
      } else {
        await xBase.sql(
          "DELETE FROM faculty_evaluation_marks WHERE lower(course_code) = lower($1) AND component = $2;",
          [scope.matched.code, examInfo.componentName]
        );
      }
    }

    campusStore.resetEvaluationMarks({
      enrollment,
      course_code: scope.matched.code,
      component: examInfo.componentName,
    });

    res.json({
      success: true,
      message: "Evaluation marks successfully cleared.",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 5. ASSIGNMENTS & EVALUATIONS (Scoped to faculty's assigned courses)
// =============================================================================

export const getFacultyAssignments = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const assignedCourses = await getAssignedCoursesForFaculty(profile);
    const assignedCodes = new Set(
      assignedCourses.map((c) => String(c.code || "").toLowerCase())
    );
    const assignedNames = new Set(
      assignedCourses.map((c) => String(c.name || "").toLowerCase())
    );

    let raw = [];
    if (xBase.isMongoConnected) {
      raw = await Assignment.find().lean().sort({ createdAt: -1 });
    } else {
      raw = campusStore.getAssignments() || [];
    }

    const filtered = raw.filter((a) => {
      const code = String(a.courseCode || "").toLowerCase();
      const subj = String(a.course || a.subject || "").toLowerCase();
      return (code && assignedCodes.has(code)) || (subj && assignedNames.has(subj));
    });

    const studentsCountByCode = new Map(
      assignedCourses.map((c) => [String(c.code || "").toLowerCase(), Number(c.students) || 0])
    );

    const assignments = filtered.map((a) => {
      const subs = Array.isArray(a.submissions)
        ? a.submissions
        : Array.isArray(a.submissionsList)
          ? a.submissionsList
          : [];
      const maxMarks = Number(a.maxMarks) || 30;
      const codeKey = String(a.courseCode || "").toLowerCase();
      const matchedCourse = assignedCourses.find(
        (c) =>
          (codeKey && String(c.code).toLowerCase() === codeKey) ||
          String(c.name || "").toLowerCase() === String(a.course || a.subject || "").toLowerCase()
      );
      const totalEnrolled =
        (matchedCourse && Number(matchedCourse.students)) ||
        studentsCountByCode.get(codeKey) ||
        0;

      return {
        id: a.assignmentId || String(a._id || a.id),
        assignmentId: a.assignmentId || String(a._id || a.id),
        title: a.title,
        courseCode: a.courseCode || matchedCourse?.code || "",
        course: a.course || a.subject || "",
        subject: a.subject || a.course || "",
        dueDate: a.dueDate || "",
        submissions: subs.length,
        totalStudents: totalEnrolled,
        status: a.status || "Active",
        marks: `${maxMarks} Marks`,
        maxMarks,
        description: a.description || a.instructions || "",
        submissionsList: subs.map((sub, idx) => {
          const fileOnDisk = resolveExistingUploadPath(sub.fileUrl || sub.file);
          const hasGradeValue =
            sub.marksObtained !== undefined && sub.marksObtained !== null;
          return {
            id: idx + 1,
            roll: sub.studentEnrollment || sub.roll || "",
            name: sub.studentName || sub.name || "",
            submittedAt: sub.submittedAt
              ? typeof sub.submittedAt === "string"
                ? sub.submittedAt
                : new Date(sub.submittedAt).toLocaleDateString("en-IN")
              : "",
            file: sub.file || "",
            hasFile: Boolean(fileOnDisk),
            marksObtained: hasGradeValue ? Number(sub.marksObtained) : null,
            grade:
              sub.grade ||
              (hasGradeValue ? `${sub.marksObtained}/${maxMarks}` : "Pending"),
            feedback: sub.feedback || "",
            status: sub.status || "Submitted",
          };
        }),
      };
    });

    res.json({ success: true, count: assignments.length, assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createFacultyAssignment = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { title, course, courseCode, dueDate, maxMarks, marks, description } = req.body;
    const cleanTitle = String(title || "").trim();
    const cleanDueDate = String(dueDate || "").trim();
    if (!cleanTitle || !cleanDueDate) {
      return res.status(400).json({ success: false, message: "Title and due date are required." });
    }

    const scope = await resolveOwnedCourseFromSubject(profile, courseCode || course);
    if (scope.errorStatus) {
      return res.status(scope.errorStatus).json({ success: false, message: scope.message });
    }
    if (!scope.matched) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only create assignments for your own assigned courses.",
      });
    }

    const maxMarksNum =
      maxMarks !== undefined
        ? Number(maxMarks)
        : parseInt(String(marks || "").replace(/\D/g, ""), 10) || 30;
    if (!Number.isFinite(maxMarksNum) || maxMarksNum < 1 || maxMarksNum > 200) {
      return res.status(400).json({
        success: false,
        message: "Maximum marks must be between 1 and 200.",
      });
    }

    const assignmentId = "asg_" + Date.now();
    const totalStudents = Number(scope.matched.students) || 0;

    const newAssignment = {
      id: assignmentId,
      assignmentId,
      title: cleanTitle,
      course: scope.matched.name,
      subject: scope.matched.name,
      courseCode: scope.matched.code,
      dueDate: cleanDueDate,
      submissions: 0,
      totalStudents,
      status: "Active",
      marks: `${maxMarksNum} Marks`,
      maxMarks: maxMarksNum,
      description: String(description || "").trim(),
      submissionsList: [],
    };

    if (xBase.isMongoConnected) {
      await Assignment.create({
        assignmentId,
        courseCode: scope.matched.code,
        subject: scope.matched.name,
        course: scope.matched.name,
        title: newAssignment.title,
        description: newAssignment.description,
        dueDate: cleanDueDate,
        maxMarks: maxMarksNum,
        marks: newAssignment.marks,
        status: "Active",
        totalStudents,
        submissions: [],
      });
    }

    campusStore.addAssignment(newAssignment);

    res.status(201).json({
      success: true,
      message: `Assignment "${newAssignment.title}" published successfully.`,
      assignment: newAssignment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFacultyAssignment = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id } = req.params;
    const assignedCourses = await getAssignedCoursesForFaculty(profile);
    const assignedCodes = new Set(assignedCourses.map((c) => String(c.code).toLowerCase()));
    const assignedNames = new Set(assignedCourses.map((c) => String(c.name).toLowerCase()));

    let existing = null;
    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      existing = await Assignment.findOne(query).lean();
    } else {
      existing = (campusStore.getAssignments() || []).find(
        (a) => String(a.assignmentId || a.id) === String(id)
      );
    }

    if (!existing) {
      return res.status(404).json({ success: false, message: "Assignment not found." });
    }
    const ownsAsg =
      (existing.courseCode && assignedCodes.has(String(existing.courseCode).toLowerCase())) ||
      assignedNames.has(String(existing.course || existing.subject || "").toLowerCase());
    if (!ownsAsg) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only update assignments for your own assigned courses.",
      });
    }

    const { title, dueDate, maxMarks, marks, description, status } = req.body;
    const updates = {};
    if (title !== undefined) {
      const cleanTitle = String(title).trim();
      if (!cleanTitle) {
        return res.status(400).json({ success: false, message: "Assignment title cannot be empty." });
      }
      updates.title = cleanTitle;
    }
    if (dueDate !== undefined) {
      const cleanDueDate = String(dueDate).trim();
      if (!cleanDueDate) {
        return res.status(400).json({ success: false, message: "Due date cannot be empty." });
      }
      updates.dueDate = cleanDueDate;
    }
    if (maxMarks !== undefined || marks !== undefined) {
      const parsedMax =
        maxMarks !== undefined
          ? Number(maxMarks)
          : parseInt(String(marks).replace(/\D/g, ""), 10);
      if (!Number.isFinite(parsedMax) || parsedMax < 1 || parsedMax > 200) {
        return res.status(400).json({
          success: false,
          message: "Maximum marks must be between 1 and 200.",
        });
      }
      updates.maxMarks = parsedMax;
      updates.marks = `${parsedMax} Marks`;
    }
    if (description !== undefined) updates.description = String(description).trim();
    if (status) updates.status = status;

    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      await Assignment.findOneAndUpdate(query, { $set: updates }, { new: true });
    }

    const updated = campusStore.updateAssignment(id, updates);

    res.json({
      success: true,
      message: "Assignment updated successfully.",
      assignment: updated || updates,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteFacultyAssignment = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id } = req.params;
    const assignedCourses = await getAssignedCoursesForFaculty(profile);
    const assignedCodes = new Set(assignedCourses.map((c) => String(c.code).toLowerCase()));
    const assignedNames = new Set(assignedCourses.map((c) => String(c.name).toLowerCase()));

    let existing = null;
    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      existing = await Assignment.findOne(query).lean();
    } else {
      existing = (campusStore.getAssignments() || []).find(
        (a) => String(a.assignmentId || a.id) === String(id)
      );
    }

    if (!existing) {
      return res.status(404).json({ success: false, message: "Assignment not found." });
    }
    const ownsAsg =
      (existing.courseCode && assignedCodes.has(String(existing.courseCode).toLowerCase())) ||
      assignedNames.has(String(existing.course || existing.subject || "").toLowerCase());
    if (!ownsAsg) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only delete assignments for your own assigned courses.",
      });
    }

    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      await Assignment.findOneAndDelete(query);
    }

    campusStore.deleteAssignment(id);

    res.json({ success: true, message: "Assignment removed successfully." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const gradeFacultyAssignment = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id } = req.params;
    const { marks, feedback, studentEnrollment } = req.body;

    const assignedCourses = await getAssignedCoursesForFaculty(profile);
    const assignedCodes = new Set(assignedCourses.map((c) => String(c.code).toLowerCase()));
    const assignedNames = new Set(assignedCourses.map((c) => String(c.name).toLowerCase()));

    let existing = null;
    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      existing = await Assignment.findOne(query).lean();
    } else {
      existing = (campusStore.getAssignments() || []).find(
        (a) => String(a.assignmentId || a.id) === String(id)
      );
    }

    if (!existing) {
      return res.status(404).json({ success: false, message: "Assignment not found." });
    }

    const ownsAsg =
      (existing.courseCode && assignedCodes.has(String(existing.courseCode).toLowerCase())) ||
      assignedNames.has(String(existing.course || existing.subject || "").toLowerCase());
    if (!ownsAsg) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only grade submissions for your own assigned courses.",
      });
    }

    const maxMarks = Number(existing.maxMarks) || 30;
    const numericMarks = Number(marks);
    if (
      marks === "" ||
      marks === null ||
      marks === undefined ||
      !Number.isFinite(numericMarks) ||
      numericMarks < 0 ||
      numericMarks > maxMarks
    ) {
      return res.status(400).json({
        success: false,
        message: `Marks must be between 0 and ${maxMarks}.`,
      });
    }

    const subs = Array.isArray(existing.submissions)
      ? existing.submissions
      : Array.isArray(existing.submissionsList)
        ? existing.submissionsList
        : [];
    const targetSub = subs.find(
      (s) => String(s.studentEnrollment || s.roll || "") === String(studentEnrollment || "")
    );
    if (!targetSub) {
      return res.status(404).json({
        success: false,
        message: "Student submission record not found for this assignment.",
      });
    }

    const formattedGrade = `${numericMarks}/${maxMarks}`;
    const cleanFeedback = String(feedback || "").trim();

    if (xBase.isMongoConnected) {
      const query = {
        $or: [{ assignmentId: id }],
        "submissions.studentEnrollment": String(studentEnrollment),
      };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      await Assignment.updateOne(query, {
        $set: {
          "submissions.$.marksObtained": numericMarks,
          "submissions.$.grade": formattedGrade,
          "submissions.$.feedback": cleanFeedback,
          "submissions.$.status": "Graded",
        },
      });
    }

    campusStore.gradeAssignment(id, numericMarks, cleanFeedback, studentEnrollment);

    res.json({
      success: true,
      grade: formattedGrade,
      marksObtained: numericMarks,
      maxMarks,
      message: `Submission graded (${formattedGrade}).`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const downloadFacultyAssignmentSubmissionFile = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id, enrollment } = req.params;
    const inline = req.query.inline === "1" || req.query.inline === "true";

    const assignedCourses = await getAssignedCoursesForFaculty(profile);
    const assignedCodes = new Set(assignedCourses.map((c) => String(c.code).toLowerCase()));
    const assignedNames = new Set(assignedCourses.map((c) => String(c.name).toLowerCase()));

    let existing = null;
    if (xBase.isMongoConnected) {
      const query = { $or: [{ assignmentId: id }] };
      if (mongoose.isValidObjectId(id)) query.$or.push({ _id: id });
      existing = await Assignment.findOne(query).lean();
    } else {
      existing = (campusStore.getAssignments() || []).find(
        (a) => String(a.assignmentId || a.id) === String(id)
      );
    }

    if (!existing) {
      return res.status(404).json({ success: false, message: "Assignment not found." });
    }

    const ownsAsg =
      (existing.courseCode && assignedCodes.has(String(existing.courseCode).toLowerCase())) ||
      assignedNames.has(String(existing.course || existing.subject || "").toLowerCase());
    if (!ownsAsg) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only access submissions for your own assigned courses.",
      });
    }

    const subs = Array.isArray(existing.submissions)
      ? existing.submissions
      : Array.isArray(existing.submissionsList)
        ? existing.submissionsList
        : [];
    const targetSub = subs.find(
      (s) => String(s.studentEnrollment || s.roll || "") === String(enrollment || "")
    );
    if (!targetSub) {
      return res.status(404).json({
        success: false,
        message: "Student submission not found.",
      });
    }

    const absPath = resolveExistingUploadPath(targetSub.fileUrl || targetSub.file);
    if (!absPath) {
      return res.status(404).json({
        success: false,
        message: "Submission file does not exist on the server.",
      });
    }

    const downloadName = targetSub.file || path.basename(absPath);
    if (inline) {
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${String(downloadName).replace(/["\r\n]/g, "")}"`
      );
      return res.sendFile(absPath);
    }
    return res.download(absPath, downloadName);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 6. STUDY MATERIALS (Scoped to faculty's assigned courses)
// =============================================================================

export const getFacultyMaterials = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const assignedCourses = await getAssignedCoursesForFaculty(profile);
    const assignedCodes = assignedCourses.map((c) => c.code);

    const materials = getCourseStudyMaterialsByFacultyOrCourses(
      profile.facultyId,
      assignedCodes
    );

    res.json({ success: true, count: materials.length, materials });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createFacultyMaterial = async (req, res) => {
  const courseCodeOrName = req.body?.courseCode || req.body?.course;
  req.params.code = courseCodeOrName;
  return uploadCourseMaterial(req, res);
};

export const downloadFacultyMaterial = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id } = req.params;
    const material = getCourseStudyMaterialById(id);
    if (!material) {
      return res.status(404).json({ success: false, message: "Material not found." });
    }

    const ownership = await assertFacultyOwnsCourse(profile, material.courseCode);
    if (ownership.errorStatus) {
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    const safeStored = path.basename(material.storedFilename || "");
    const absPath = path.join(PRIVATE_MATERIALS_DIR, safeStored);
    if (!safeStored || !fs.existsSync(absPath)) {
      return res.status(404).json({ success: false, message: "File not found on server." });
    }
    return res.download(absPath, material.fileName || safeStored);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFacultyMaterial = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id } = req.params;
    const existing = getCourseStudyMaterialById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Study material not found." });
    }

    const ownership = await assertFacultyOwnsCourse(profile, existing.courseCode);
    if (ownership.errorStatus) {
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    const { title, type } = req.body;
    const updated = updateSqliteCourseMaterial(id, { title, type });

    if (xBase.isMongoConnected) {
      await StudyMaterial.findOneAndUpdate(
        { $or: [{ materialId: id }] },
        {
          $set: {
            ...(title && { title: String(title).trim() }),
            ...(type && { type, resourceType: type }),
          },
        }
      ).catch(() => {});
    }

    res.json({
      success: true,
      message: "Study material updated successfully.",
      material: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteFacultyMaterial = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const { id } = req.params;
    const existing = getCourseStudyMaterialById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Study material not found." });
    }

    const ownership = await assertFacultyOwnsCourse(profile, existing.courseCode);
    if (ownership.errorStatus) {
      return res.status(ownership.errorStatus).json({
        success: false,
        message: ownership.message,
      });
    }

    deleteSqliteCourseMaterial(id);
    const safeStored = path.basename(existing.storedFilename || "");
    if (safeStored) {
      cleanupTempFile({ path: path.join(PRIVATE_MATERIALS_DIR, safeStored) });
    }

    if (xBase.isMongoConnected) {
      await StudyMaterial.findOneAndDelete({ materialId: id }).catch(() => {});
    }

    campusStore.deleteStudyMaterial(id);

    res.json({ success: true, message: "Study material removed successfully." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 7. FACULTY TIMETABLE & NOTICES (Unified DB + Auth)
// =============================================================================

export const getFacultyTimetable = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const schedule = getTimetableForFaculty({
      facultyId: profile.facultyId,
      facultyName: profile.name,
    });
    const { full: todayWeekday } = getWeekdayTokens();

    res.json({
      success: true,
      faculty: {
        facultyId: profile.facultyId,
        name: profile.name,
        designation: profile.designation,
        department: profile.department,
      },
      todayWeekday,
      count: schedule.length,
      schedule,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFacultyNotices = async (req, res) => {
  try {
    let rawNotices = [];
    if (xBase.isMongoConnected) {
      rawNotices = await Notice.find({}).sort({ createdAt: -1, noticeId: -1 }).lean();
    } else {
      rawNotices = campusStore.getNotices() || [];
    }

    const viewer = { role: "faculty" };
    const visibleRaw = rawNotices.filter((n) => doesNoticeMatchViewer(n, viewer));

    const notices = visibleRaw.map((n, idx) => {
      const firstAtt =
        Array.isArray(n.attachments) && n.attachments.length > 0 ? n.attachments[0] : null;
      return {
        id: n.refNo || String(n.noticeId) || String(n._id || idx + 1),
        noticeId: n.noticeId,
        refNo: n.refNo || "",
        title: n.title,
        category: n.category || "General",
        department: n.department || "Administration",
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
        priority: n.priority || "Medium",
        isUrgent: Boolean(n.isUrgent),
        description: n.description || "",
        attachments: Array.isArray(n.attachments) ? n.attachments : [],
        attachmentUrl: firstAtt?.fileUrl || "",
        attachmentName: firstAtt?.fileName || "",
      };
    });

    res.json({ success: true, count: notices.length, notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =============================================================================
// 7. FACULTY SETTINGS & ANONYMIZED AI COURSE ATTENDANCE CONTEXT
// =============================================================================

export const getFacultySettings = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const preferences = getFacultySettingsPreferences({
      userId: req.user.id,
      facultyId: profile.facultyId,
    });

    res.json({
      success: true,
      profile: {
        userId: profile.userId,
        facultyId: profile.facultyId,
        name: profile.name,
        designation: profile.designation,
        department: profile.department,
        gtuRecognition: profile.gtuRecognition || profile.gtuCode || "",
        email: profile.email || profile.collegeEmail || "",
      },
      preferences,
      allowedSlots: ALLOWED_FACULTY_SLOTS,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFacultySettings = async (req, res) => {
  try {
    const profile = await buildAuthenticatedFacultyProfile(req.user);
    const current = getFacultySettingsPreferences({
      userId: req.user.id,
      facultyId: profile.facultyId,
    });

    const {
      submissionAlerts,
      examDutyAlerts,
      departmentCirculars,
      preferredSlot,
      consultationHours,
    } = req.body || {};

    if (
      preferredSlot !== undefined &&
      !ALLOWED_FACULTY_SLOTS.includes(preferredSlot)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please choose a valid lecture slot preference.",
      });
    }

    const updated = updateFacultySettingsPreferences({
      userId: req.user.id,
      facultyId: profile.facultyId,
      submissionAlerts:
        typeof submissionAlerts === "boolean"
          ? submissionAlerts
          : current.submissionAlerts,
      examDutyAlerts:
        typeof examDutyAlerts === "boolean"
          ? examDutyAlerts
          : current.examDutyAlerts,
      departmentCirculars:
        typeof departmentCirculars === "boolean"
          ? departmentCirculars
          : current.departmentCirculars,
      preferredSlot:
        preferredSlot !== undefined ? preferredSlot : current.preferredSlot,
      consultationHours:
        typeof consultationHours === "string"
          ? consultationHours
          : current.consultationHours,
    });

    res.json({
      success: true,
      message: "Faculty settings and preferences saved.",
      preferences: updated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export async function buildAnonymizedFacultyAiContext(user) {
  const profile = await buildAuthenticatedFacultyProfile(user);
  const assignedCourses = await getAssignedCoursesForFaculty(profile);

  const studentPlaceholderMap = new Map();
  let nextStudentTokenNumber = 1;

  const perCourseData = await Promise.all(
    assignedCourses.map(async (course) => {
      const enrolled = Array.isArray(course._enrolledRoster)
        ? course._enrolledRoster
        : await getEnrolledStudentsForCourse(course);
      const attByEnrollment = new Map();

      if (xBase.isPostgresConnected) {
        try {
          const attRes = await xBase.sql(
            `SELECT student_enrollment, status
             FROM attendance_records
             WHERE lower(course_code) = lower($1);`,
            [course.code]
          );
          for (const row of attRes?.rows || []) {
            const enr = String(row.student_enrollment || "").trim();
            if (!attByEnrollment.has(enr)) {
              attByEnrollment.set(enr, { held: 0, attended: 0 });
            }
            const stat = attByEnrollment.get(enr);
            stat.held += 1;
            if (String(row.status || "").toLowerCase() === "present") {
              stat.attended += 1;
            }
          }
        } catch (err) {
          console.warn("Faculty AI attendance PG lookup warning:", err.message);
        }
      } else {
        const storeRows = campusStore.getAttendanceRecords({
          course_code: course.code,
        });
        for (const row of storeRows) {
          const enr = String(row.student_enrollment || "").trim();
          if (!attByEnrollment.has(enr)) {
            attByEnrollment.set(enr, { held: 0, attended: 0 });
          }
          const stat = attByEnrollment.get(enr);
          stat.held += 1;
          if (String(row.status || "").toLowerCase() === "present") {
            stat.attended += 1;
          }
        }
      }

      return { course, enrolled, attByEnrollment };
    })
  );

  const courseSummaries = [];

  for (const { course, enrolled, attByEnrollment } of perCourseData) {
    const lowAttendanceRecords = [];
    let recordedStudentsCount = 0;

    for (const student of enrolled) {
      const enr = String(student.enrollment || "").trim();
      const stats = attByEnrollment.get(enr);

      let held = stats?.held || 0;
      let attended = stats?.attended || 0;
      let pct = held > 0 ? Math.round((attended / held) * 100) : null;

      // Fall back to student's recorded cumulative_attendance only when explicit session records don't exist yet
      if (pct === null && student.cumulative_attendance !== undefined && student.cumulative_attendance !== null) {
        pct = Math.round(Number(student.cumulative_attendance));
      }

      if (pct !== null) {
        recordedStudentsCount += 1;
      }

      if (pct !== null && pct < 75) {
        const placeholder = `[[STUDENT_${nextStudentTokenNumber++}]]`;
        studentPlaceholderMap.set(placeholder, {
          name: student.name,
          enrollment: enr,
          courseCode: course.code,
          attendancePercentage: pct,
          attended,
          held,
        });

        lowAttendanceRecords.push({
          studentRef: placeholder,
          attendancePercentage: pct,
          ...(held > 0 ? { attendedLectures: attended, totalHeldLectures: held } : {}),
          shortfallBelow75: 75 - pct,
        });
      }
    }

    courseSummaries.push({
      courseCode: course.code,
      courseName: course.name,
      department: course.department,
      semester: course.semesterNumber || course.semester || "",
      enrolledStudentsCount: enrolled.length,
      studentsWithAttendanceRecords: recordedStudentsCount,
      minimumRequiredPercentage: 75,
      defaultersBelow75Count: lowAttendanceRecords.length,
      defaultersBelow75: lowAttendanceRecords,
    });
  }

  // Note: aiContext contains ZERO student names, enrollment numbers, or emails.
  return {
    aiContext: {
      facultyDepartment: profile.department || "Engineering",
      facultyDesignation: profile.designation || "Faculty",
      assignedCoursesCount: courseSummaries.length,
      assignedCourses: courseSummaries,
    },
    studentPlaceholderMap,
  };
}
