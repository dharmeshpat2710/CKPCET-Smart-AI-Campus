import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";
import path from "path";

import authRoutes from "./routes/authRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import facultyRoutes from "./routes/facultyRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import noticeRoutes from "./routes/noticeRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";

import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { xBase } from "./config/xbase.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize XBase Multi-Model Engine (PostgreSQL, MongoDB, BaseX)
xBase.init().catch((err) => console.error("XBase Init error:", err));

// Security & Logger Middlewares
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: "*", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Serve uploaded files statically
const uploadsPath = path.join(process.cwd(), "uploads");
app.use("/uploads", express.static(uploadsPath));

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    institution: "C.K. Pithawala College of Engineering & Technology, Surat",
    gtuInstituteCode: "009",
    uptimeSeconds: Math.floor(process.uptime()),
    version: "v1.0.0",
  });
});

// Database Architecture & Multi-Engine Status
app.get("/api/database/status", async (req, res) => {
  await xBase.checkBaseX().catch(() => {});
  res.json({
    success: true,
    engine: "XBase Polyglot Multi-Model Query Engine",
    databases: {
      relational: {
        engine: "PostgreSQL",
        port: 5432,
        connected: xBase.isPostgresConnected,
        tables: ["departments", "users", "students", "faculty", "courses", "attendance_records", "exam_results", "fee_transactions"],
        recordsCount: {
          students: xBase.dataset.students.length,
          faculty: xBase.dataset.faculty.length,
          courses: xBase.dataset.courses.length,
          attendance: xBase.dataset.attendanceRecords.length,
          results: xBase.dataset.examResults.length,
          fees: xBase.dataset.feeTransactions.length,
        },
      },
      document: {
        engine: "MongoDB",
        port: 27017,
        connected: xBase.isMongoConnected,
        collections: ["notices", "assignments", "study_materials", "ai_conversations", "inquiries"],
        recordsCount: {
          notices: xBase.dataset.notices.length,
          assignments: xBase.dataset.assignments.length,
          studyMaterials: xBase.dataset.studyMaterials.length,
          inquiries: xBase.dataset.inquiries.length,
        },
      },
      xml: {
        engine: "BaseX",
        port: 8080,
        connected: xBase.isBaseXConnected,
        features: ["XML Database", "XQuery 3.1 Processor", "REST API", "Full-Text Search"],
      },
    },
  });
});

// API Routes Mounting
app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/public", publicRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🎓 CKPCET Smart AI Campus Backend API Server Running`);
  console.log(`📡 Port: http://localhost:${PORT}`);
  console.log(`🏛️  Institution: C.K. Pithawala College of Engg & Tech`);
  console.log(`🆔 GTU Institute Code: 009 | Surat, Gujarat`);
  console.log(`====================================================`);
});
