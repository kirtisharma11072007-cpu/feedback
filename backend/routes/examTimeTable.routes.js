import express from 'express';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';
import {
  getExamTimeTable,
  getExamTimeTableById,
  createExamTimeTable,
  updateExamTimeTableByExamCategory,
  deleteExamTimeTableByExamCategory,
  getExamTimeTableByExamCategory,
  getHallTicketData
} from '../controller/examtimetable.controller.js';

const router = express.Router();

router.get('/', authenticate, getExamTimeTable);
router.get('/hall-ticket/data', authenticate, getHallTicketData);
router.get('/examcategory/:examCategoryId', authenticate, getExamTimeTableByExamCategory);
router.get('/:id', authenticate, getExamTimeTableById);

router.post('/', [authenticate, adminOnly], createExamTimeTable);
router.put('/examcategory/:examCategoryId', [authenticate, adminOnly], updateExamTimeTableByExamCategory);
router.delete('/examcategory/:examCategoryId', [authenticate, adminOnly], deleteExamTimeTableByExamCategory);

export default router;