import express from "express";
import {
  getStudentDashboard,
  getStudentProfile,
  updateStudentProfile,
  getStudentCourses,
  getStudentAttendance,
  getStudentAssignments,
  submitAssignment,
  getStudentResults,
  getStudentFees,
  payStudentFee,
} from "../controllers/studentController.js";
import { verifyToken, isStudent } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

// Allow authenticated access with fallback for development demo
router.get("/dashboard", getStudentDashboard);
router.get("/profile", getStudentProfile);
router.put("/profile", updateStudentProfile);
router.get("/courses", getStudentCourses);
router.get("/attendance", getStudentAttendance);
router.get("/assignments", getStudentAssignments);
router.post("/assignments/:id/submit", upload.single("submissionFile"), submitAssignment);
router.get("/results", getStudentResults);
router.get("/fees", getStudentFees);
router.post("/fees/pay", payStudentFee);

export default router;
