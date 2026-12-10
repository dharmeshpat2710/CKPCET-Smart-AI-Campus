import express from "express";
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
  getAllFees,
  updateFee,
  getAllBooks,
  addBook,
  updateBook,
  deleteBook,
  getAllPlacements,
  addPlacement,
  updatePlacement,
  deletePlacement,
  getDatabaseBackup,
} from "../controllers/adminController.js";
import { sendFeeReminderEmail } from "../services/emailService.js";

const router = express.Router();

router.get("/stats", getAdminStats);
router.get("/students", getAllStudents);
router.post("/students", registerStudent);
router.put("/students/:enrollment", updateStudent);
router.delete("/students/:enrollment", deleteStudent);

// Faculty CRUD
router.get("/faculty", getAllFaculty);
router.post("/faculty", addFaculty);
router.put("/faculty/:id", updateFaculty);
router.delete("/faculty/:id", deleteFaculty);

// Departments CRUD
router.get("/departments", getAllDepartments);
router.post("/departments", addDepartment);
router.put("/departments/:id", updateDepartment);
router.delete("/departments/:id", deleteDepartment);

// Courses CRUD
router.get("/courses", getAllCourses);
router.post("/courses", addCourse);
router.put("/courses/:code", updateCourse);
router.delete("/courses/:code", deleteCourse);

// Results CRUD
router.get("/results", getAllResults);
router.post("/results", updateResult);
router.put("/results/:enrollment", updateResult);
router.delete("/results/:enrollment", deleteResult);

// Fees CRUD
router.get("/fees", getAllFees);
router.post("/fees", updateFee);
router.put("/fees/:enrollment", updateFee);

// Library CRUD
router.get("/library", getAllBooks);
router.post("/library", addBook);
router.put("/library/:id", updateBook);
router.delete("/library/:id", deleteBook);

// Placements CRUD
router.get("/placements", getAllPlacements);
router.post("/placements", addPlacement);
router.put("/placements/:id", updatePlacement);
router.delete("/placements/:id", deletePlacement);

router.get("/backup", getDatabaseBackup);

// Send automated fee reminder email to student
router.post("/send-fee-reminder", async (req, res) => {
  try {
    const { name, enrollment, department, semester, due, total, paid, email } = req.body;

    if (!name || !enrollment || !due) {
      return res.status(400).json({
        success: false,
        message: "Missing required student fee information.",
      });
    }

    const emailResult = await sendFeeReminderEmail({
      name,
      enrollment,
      department: department || "Information Technology",
      semester: semester || 5,
      due: due || "₹46,200",
      total: total || "₹46,200",
      paid: paid || "₹0",
      targetEmail: email || "dharmeshpat2710@gmail.com",
    });

    if (emailResult.success) {
      return res.json({
        success: true,
        message: `Fee reminder email successfully dispatched to ${emailResult.deliveredTo} for student ${name} (${enrollment}).`,
        delivery: emailResult,
      });
    } else {
      return res.status(500).json({
        success: false,
        message: `Email sending failed: ${emailResult.error || "SMTP error"}`,
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
