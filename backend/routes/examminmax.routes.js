import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
  getExamMinMax,
  getExamMinMaxById,
  createExamMinMax,
  updateExamMinMaxByExamCategory,
  deleteExamMinMaxByExamCategory,
  getExamMinMaxByExamCategory,
  getMaxMarksByExamCategoryAndSubject
} from '../controller/examminmax.controller.js';

const router = express.Router();

router.get('/examcategory/:examCategoryId', authenticate, getExamMinMaxByExamCategory);
router.get('/:examCategoryId/:subjectId', authenticate, getMaxMarksByExamCategoryAndSubject);
router.get('/:id', authenticate, getExamMinMaxById);
router.get('/', authenticate, getExamMinMax);

router.post('/', authenticate, createExamMinMax);
router.put('/examcategory/:examCategoryId', authenticate, updateExamMinMaxByExamCategory);
router.delete('/examcategory/:examCategoryId', authenticate, deleteExamMinMaxByExamCategory);

export default router;