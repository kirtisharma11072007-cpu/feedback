import express from 'express';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';
import {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
} from '../controller/subject.controller.js';

const router = express.Router();

router.get('/', getSubjects); 
router.post('/', [authenticate, adminOnly], createSubject);
router.put('/:id', [authenticate, adminOnly], updateSubject);
router.delete('/:id', [authenticate, adminOnly], deleteSubject);
router.get('/:id', authenticate, getSubjectById);

export default router;