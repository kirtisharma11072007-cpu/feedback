import express from 'express';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import {
  createMarks,
  getMarks,
  getMarkById,
  updateMarks,
  deleteMarks,
  getSubjectsWithFaculty,
  getMarksBySubject,
  getConsolidatedMarks
} from '../controller/exammarks.controller.js';

const router = express.Router();
// Routes that only admin can access
router.delete('/:id', [authenticate, adminOnly], deleteMarks);

// Routes that both faculty and admin can access
router.post('/', [authenticate, facultyAndAdmin], createMarks);
router.put('/', [authenticate, facultyAndAdmin], updateMarks);
router.get('/subjects', [authenticate, facultyAndAdmin], getSubjectsWithFaculty);

// Routes accessible by all authenticated users (admin, faculty, students)
router.get('/', authenticate, getMarks);
router.get('/consolidated', authenticate, getConsolidatedMarks);
router.get('/subject', authenticate, getMarksBySubject);
router.get('/:id', authenticate, getMarkById)

export default router;
