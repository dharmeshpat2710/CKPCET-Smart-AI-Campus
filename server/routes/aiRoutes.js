import express from "express";
import { verifyToken, isFaculty } from "../middleware/auth.js";
import {
  chatWithAI,
  generateQuestionPaper,
  generateLessonPlan,
} from "../controllers/aiController.js";

const router = express.Router();

// Universal AI Chat endpoint (requires verified JWT auth token)
router.post("/chat", verifyToken, chatWithAI);

// Faculty Generative AI endpoints (require verified faculty JWT auth token)
router.post("/generate-question-paper", verifyToken, isFaculty, generateQuestionPaper);
router.post("/generate-lesson-plan", verifyToken, isFaculty, generateLessonPlan);

export default router;
