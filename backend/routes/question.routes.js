import express from "express";
import authenticate from "../middleware/adminOnly.js";
import {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion
} from "../controller/question.controller.js";

const router = express.Router();

// Remove authentication for GET requests that students need
router.post("/", authenticate, createQuestion);
router.get("/", getQuestions); // Removed authenticate
router.get("/:id", authenticate, getQuestionById);
router.put("/:id", authenticate, updateQuestion);
router.delete("/:id", authenticate, deleteQuestion);

export default router;