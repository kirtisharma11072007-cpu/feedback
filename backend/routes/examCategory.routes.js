import express from 'express';
import { createExamCategory, getExamCategories, updateExamCategory, deleteExamCategory } from '../controller/examcategory.controller.js';
import authenticate from '../middleware/adminOnly.js';

const router = express.Router();

router.post('/', authenticate, createExamCategory);
router.get('/', authenticate, getExamCategories);
router.put('/:id', authenticate, updateExamCategory);
router.delete('/:id', authenticate, deleteExamCategory);

export default router;