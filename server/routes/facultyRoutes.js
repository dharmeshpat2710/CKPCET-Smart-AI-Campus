import express from "express";
import { verifyToken, isFaculty } from "../middleware/auth.js";
import { handleCourseMaterialUpload } from "../middleware/upload.js";
import { changePassword } from "../controllers/authController.js";
import {
  getFacultyDashboard,
  getFacultyProfile,
  updateFacultyProfile,
  getFacultyFilterOptions,
  // 1. Courses CRUD
  getFacultyCourses,
  rejectCourseAllocationByFaculty,
  updateFacultyCourse,
  rejectCourseDeletionByFaculty,
  getCourseStudents,
  getCourseMaterialsForFaculty,
  uploadCourseMaterial,
  // 2. Attendance CRUD
  getAttendanceRoster,
  saveAttendanceRecords,
  deleteAttendanceSession,
  // 3. Marks CRUD
  getStudentMarks,
  saveStudentMarks,
  resetStudentMarks,
  // 4. Assignments CRUD
  getFacultyAssignments,
  createFacultyAssignment,
  updateFacultyAssignment,
  deleteFacultyAssignment,
  gradeFacultyAssignment,
  downloadFacultyAssignmentSubmissionFile,
  // 5. Study Materials CRUD
  getFacultyMaterials,
  createFacultyMaterial,
  updateFacultyMaterial,
  deleteFacultyMaterial,
  downloadFacultyMaterial,
  // 6. Timetable, Notices & Settings
  getFacultyTimetable,
  getFacultyNotices,
  getFacultySettings,
  updateFacultySettings,
} from "../controllers/facultyController.js";

const router = express.Router();

// Every /faculty API requires a verified JWT auth token with the faculty role
router.use(verifyToken, isFaculty);

// Faculty Dashboard, Profile & Filter Options
router.get("/dashboard", getFacultyDashboard);
router.get("/profile", getFacultyProfile);
router.put("/profile", updateFacultyProfile);
router.post("/change-password", changePassword);
router.get("/options", getFacultyFilterOptions);

// 1. My Assigned Courses (Admin-only allocation & deletion)
router.get("/courses", getFacultyCourses);
router.post("/courses", rejectCourseAllocationByFaculty);
router.put("/courses/:code", updateFacultyCourse);
router.delete("/courses/:code", rejectCourseDeletionByFaculty);
router.get("/courses/:code/students", getCourseStudents);
router.get("/courses/:code/materials", getCourseMaterialsForFaculty);
router.post("/courses/:code/materials", handleCourseMaterialUpload, uploadCourseMaterial);

// 2. Classroom Attendance CRUD
router.get("/attendance", getAttendanceRoster);
router.post("/attendance", saveAttendanceRecords);
router.post("/attendance/mark", saveAttendanceRecords);
router.delete("/attendance", deleteAttendanceSession);

// 3. Student Evaluation Marks CRUD
router.get("/marks", getStudentMarks);
router.post("/marks", saveStudentMarks);
router.delete("/marks", resetStudentMarks);

// 4. Assignments & Evaluations CRUD
router.get("/assignments", getFacultyAssignments);
router.post("/assignments", createFacultyAssignment);
router.post("/assignments/create", createFacultyAssignment);
router.put("/assignments/:id", updateFacultyAssignment);
router.delete("/assignments/:id", deleteFacultyAssignment);
router.post("/assignments/:id/grade", gradeFacultyAssignment);
router.get(
  "/assignments/:id/submissions/:enrollment/file",
  downloadFacultyAssignmentSubmissionFile
);

// 5. Study Materials CRUD
router.get("/materials", getFacultyMaterials);
router.get("/materials/:id/download", downloadFacultyMaterial);
router.post("/materials", handleCourseMaterialUpload, createFacultyMaterial);
router.put("/materials/:id", updateFacultyMaterial);
router.delete("/materials/:id", deleteFacultyMaterial);

// 6. Timetable, Notices & Settings
router.get("/timetable", getFacultyTimetable);
router.get("/notices", getFacultyNotices);
router.get("/settings", getFacultySettings);
router.put("/settings", updateFacultySettings);

export default router;
