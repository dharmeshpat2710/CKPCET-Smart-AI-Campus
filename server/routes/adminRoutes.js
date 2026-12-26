import express from "express";
import { verifyToken, isAdmin } from "../middleware/auth.js";
import {
  getAdminStats,
  getAllStudents,
  registerStudent,
  updateStudent,
  deleteStudent,
  getAllFaculty,
  addFaculty,
  updateFaculty,
  deleteFaculty,
  getAllDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
  getAllCourses,
  addCourse,
  updateCourse,
  deleteCourse,
  getAllResults,
  updateResult,
  deleteResult,
  getAdminAttendance,
  getAllFees,
  updateFee,
  cancelFeeRecord,
  sendFeeReminder,
  getAllBooks,
  addBook,
  updateBook,
  deleteBook,
  issueLibraryBook,
  returnLibraryBook,
  getAllPlacements,
  addPlacement,
  updatePlacement,
  deletePlacement,
  getDatabaseBackup,
  restoreDatabaseBackup,
  getAdminSettings,
  updateAdminSettings,
  getAdminAiAnalytics,
  getAdminTimetable,
  createAdminTimetableSlot,
  updateAdminTimetableSlot,
  deleteAdminTimetableSlot,
  getAllInquiries,
  updateInquiryStatus,
  deleteInquiry,
} from "../controllers/adminController.js";

const router = express.Router();

// Every /admin endpoint strictly requires a verified JWT token with admin role
router.use(verifyToken, isAdmin);

// Dashboard Stats
router.get("/stats", getAdminStats);

// Students Directory CRUD (Deactivate instead of permanent delete)
router.get("/students", getAllStudents);
router.post("/students", registerStudent);
router.put("/students/:enrollment", updateStudent);
router.patch("/students/:enrollment/deactivate", deleteStudent);
router.delete("/students/:enrollment", deleteStudent);

// Inquiries Inbox CRUD (Admin-only)
router.get("/inquiries", getAllInquiries);
router.put("/inquiries/:id", updateInquiryStatus);
router.delete("/inquiries/:id", deleteInquiry);

// Faculty CRUD (Deactivate instead of permanent delete)
router.get("/faculty", getAllFaculty);
router.post("/faculty", addFaculty);
router.put("/faculty/:id", updateFaculty);
router.patch("/faculty/:id/deactivate", deleteFaculty);
router.delete("/faculty/:id", deleteFaculty);

// Departments CRUD (Deactivate with in-use protection)
router.get("/departments", getAllDepartments);
router.post("/departments", addDepartment);
router.put("/departments/:id", updateDepartment);
router.patch("/departments/:id/deactivate", deleteDepartment);
router.delete("/departments/:id", deleteDepartment);

// Courses CRUD (Deactivate with in-use protection)
router.get("/courses", getAllCourses);
router.post("/courses", addCourse);
router.put("/courses/:code", updateCourse);
router.patch("/courses/:code/deactivate", deleteCourse);
router.delete("/courses/:code", deleteCourse);

// Attendance Analytics
router.get("/attendance", getAdminAttendance);

// Results CRUD (Subject-marks computed SPI/CPI; Cancel/Correct instead of delete)
router.get("/results", getAllResults);
router.post("/results", updateResult);
router.put("/results/:enrollment", updateResult);
router.post("/results/:enrollment/correct", updateResult);
router.post("/results/:enrollment/cancel", deleteResult);
router.patch("/results/:enrollment/cancel", deleteResult);
router.delete("/results/:enrollment", deleteResult);

// Fees CRUD (Server-calculated dues & receipts; Cancel/Correct instead of delete)
router.get("/fees", getAllFees);
router.post("/fees", updateFee);
router.put("/fees/:enrollment", updateFee);
router.post("/fees/:enrollment/correct", updateFee);
router.post("/fees/:enrollment/cancel", cancelFeeRecord);
router.patch("/fees/:enrollment/cancel", cancelFeeRecord);

// Library CRUD & Circulation
router.get("/library", getAllBooks);
router.post("/library", addBook);
router.put("/library/:id", updateBook);
router.patch("/library/:id/archive", deleteBook);
router.delete("/library/:id", deleteBook);
router.post("/library/issue", issueLibraryBook);
router.post("/library/return/:issueId", returnLibraryBook);

// Placements CRUD
router.get("/placements", getAllPlacements);
router.post("/placements", addPlacement);
router.put("/placements/:id", updatePlacement);
router.patch("/placements/:id/archive", deletePlacement);
router.delete("/placements/:id", deletePlacement);

router.get("/backup", getDatabaseBackup);
router.post("/backup/restore", restoreDatabaseBackup);
router.get("/settings", getAdminSettings);
router.put("/settings", updateAdminSettings);
router.get("/ai-analytics", getAdminAiAnalytics);

// Timetable Management (Admin-only with room, faculty & batch clash checks)
router.get("/timetable", getAdminTimetable);
router.post("/timetable", createAdminTimetableSlot);
router.put("/timetable/:id", updateAdminTimetableSlot);
router.delete("/timetable/:id", deleteAdminTimetableSlot);

// Send automated fee reminder email to student (DB-verified email + 24h cooldown)
router.post("/send-fee-reminder", sendFeeReminder);

export default router;
