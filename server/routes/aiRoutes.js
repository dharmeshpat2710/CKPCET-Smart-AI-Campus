import express from "express";
import {
  chatWithAI,
  generateQuestionPaper,
  generateLessonPlan,
} from "../controllers/aiController.js";

const router = express.Router();

// Universal AI Chat endpoint for Student, Faculty, and Admin
router.post("/chat", chatWithAI);

// Specialized Academic Generative AI endpoints
router.post("/generate-question-paper", generateQuestionPaper);
router.post("/generate-lesson-plan", generateLessonPlan);

export default router;
