import express from "express";
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion
} from "../controller/question.controller.js";

const router = express.Router();

// All authenticated users
router.get('/', getQuestions);
router.get('/:id', getQuestionById);

// Faculty and Admin routes
router.post('/', [authenticate, facultyAndAdmin], createQuestion);
router.put('/:id', [authenticate, facultyAndAdmin], updateQuestion);
router.delete('/:id', [authenticate, facultyAndAdmin], deleteQuestion);


export default router;