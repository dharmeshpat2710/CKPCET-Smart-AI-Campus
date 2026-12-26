import express from "express";
import {
  getStudentDashboard,
  getStudentProfile,
  updateStudentProfile,
  requestStudentEmailChangeOtp,
  verifyStudentEmailChangeOtp,
  getStudentCourses,
  getStudentCourseById,
  downloadStudentCourseMaterial,
  getStudentAttendance,
  getStudentAssignments,
  getStudentAssignmentById,
  submitAssignment,
  getStudentResults,
  getStudentFees,
  payStudentFee,
  getStudentTimetable,
  getStudentSettings,
  updateStudentSettings,
  getStudentLibrary,
  reserveStudentBook,
  getStudentNotices,
  toggleStudentNoticeBookmarkHandler,
} from "../controllers/studentController.js";
import { verifyToken, isStudent } from "../middleware/auth.js";
import { handleAssignmentUpload } from "../middleware/upload.js";

const router = express.Router();

// Strict auth check for Student Dashboard & Profile
router.get("/dashboard", verifyToken, isStudent, getStudentDashboard);
router.get("/profile", verifyToken, isStudent, getStudentProfile);
router.put("/profile", verifyToken, isStudent, updateStudentProfile);
router.post("/profile/email-otp", verifyToken, isStudent, requestStudentEmailChangeOtp);
router.post("/profile/verify-email", verifyToken, isStudent, verifyStudentEmailChangeOtp);
router.get("/courses", verifyToken, isStudent, getStudentCourses);
router.get("/courses/:id", verifyToken, isStudent, getStudentCourseById);
router.get(
  "/courses/:id/materials/:materialId/download",
  verifyToken,
  isStudent,
  downloadStudentCourseMaterial
);
router.get("/attendance", verifyToken, isStudent, getStudentAttendance);
router.get("/assignments", verifyToken, isStudent, getStudentAssignments);
router.get("/assignments/:id", verifyToken, isStudent, getStudentAssignmentById);
router.post(
  "/assignments/:id/submit",
  verifyToken,
  isStudent,
  handleAssignmentUpload,
  submitAssignment
);
router.get("/results", verifyToken, isStudent, getStudentResults);
router.get("/fees", verifyToken, isStudent, getStudentFees);
router.post("/fees/pay", verifyToken, isStudent, payStudentFee);
router.get("/timetable", verifyToken, isStudent, getStudentTimetable);
router.get("/settings", verifyToken, isStudent, getStudentSettings);
router.put("/settings", verifyToken, isStudent, updateStudentSettings);
router.get("/library", verifyToken, isStudent, getStudentLibrary);
router.post("/library/reserve", verifyToken, isStudent, reserveStudentBook);
router.get("/notices", verifyToken, isStudent, getStudentNotices);
router.post("/notices/:noticeId/bookmark", verifyToken, isStudent, toggleStudentNoticeBookmarkHandler);

export default router;
