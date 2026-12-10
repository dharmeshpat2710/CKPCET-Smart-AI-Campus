import express from "express";
import {
  getFacultyDashboard,
  getFacultyProfile,
  updateFacultyProfile,
  // 1. Courses CRUD
  getFacultyCourses,
  addFacultyCourse,
  updateFacultyCourse,
  deleteFacultyCourse,
  getCourseStudents,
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
  // 5. Study Materials CRUD
  getFacultyMaterials,
  createFacultyMaterial,
  updateFacultyMaterial,
  deleteFacultyMaterial,
} from "../controllers/facultyController.js";

const router = express.Router();

// Faculty Dashboard & Profile
router.get("/dashboard", getFacultyDashboard);
router.get("/profile", getFacultyProfile);
router.put("/profile", updateFacultyProfile);

// 1. My Courses CRUD
router.get("/courses", getFacultyCourses);
router.post("/courses", addFacultyCourse);
router.put("/courses/:code", updateFacultyCourse);
router.delete("/courses/:code", deleteFacultyCourse);
router.get("/courses/:code/students", getCourseStudents);

// 2. Classroom Attendance CRUD
router.get("/attendance", getAttendanceRoster);
router.post("/attendance", saveAttendanceRecords);
router.post("/attendance/mark", saveAttendanceRecords); // Backward compatibility
router.delete("/attendance", deleteAttendanceSession);

// 3. Student Evaluation Marks CRUD
router.get("/marks", getStudentMarks);
router.post("/marks", saveStudentMarks);
router.delete("/marks", resetStudentMarks);

// 4. Assignments & Evaluations CRUD
router.get("/assignments", getFacultyAssignments);
router.post("/assignments", createFacultyAssignment);
router.post("/assignments/create", createFacultyAssignment); // Backward compatibility
router.put("/assignments/:id", updateFacultyAssignment);
router.delete("/assignments/:id", deleteFacultyAssignment);
router.post("/assignments/:id/grade", gradeFacultyAssignment);

// 5. Study Materials & Question Bank CRUD
router.get("/materials", getFacultyMaterials);
router.post("/materials", createFacultyMaterial);
router.put("/materials/:id", updateFacultyMaterial);
router.delete("/materials/:id", deleteFacultyMaterial);

export default router;
