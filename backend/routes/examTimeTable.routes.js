import express from 'express';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';
import {
  getExamTimeTable,
  getExamTimeTableById,
  createExamTimeTable,
  updateExamTimeTableByExamCategory,
  deleteExamTimeTableByExamCategory,
  getExamTimeTableByExamCategory,
} from '../controller/examtimetable.controller.js';

const router = express.Router();

// Routes accessible by all authenticated users (admin, faculty, students)
router.get('/', authenticate, getExamTimeTable);
router.get('/:id', authenticate, getExamTimeTableById);
router.get('/examcategory/:examCategoryId', authenticate, getExamTimeTableByExamCategory);

// Routes only accessible by admin
router.post('/', [authenticate, adminOnly], createExamTimeTable);
router.put('/examcategory/:examCategoryId', [authenticate, adminOnly], updateExamTimeTableByExamCategory);
router.delete('/examcategory/:examCategoryId', [authenticate, adminOnly], deleteExamTimeTableByExamCategory);

export default router;