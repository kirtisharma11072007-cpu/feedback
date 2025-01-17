import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
} from '../controller/subject.controller.js';

const router = express.Router();

router.post('/', authenticate, createSubject);
router.get('/', authenticate, getSubjects);
router.get('/:id', authenticate, getSubjectById);
router.put('/:id', authenticate, updateSubject);
router.delete('/:id', authenticate, deleteSubject);

export default router;