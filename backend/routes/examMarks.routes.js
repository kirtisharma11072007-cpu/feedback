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
  getConsolidatedMarks,
  getSupplementaryMarks,
  registerSupplementary,
  getSupplementarySubjectsAndStudents,
  getSubjectMarksForDisplay
} from '../controller/exammarks.controller.js';

const router = express.Router();

router.delete('/:id', [authenticate, adminOnly], deleteMarks);

router.post('/', [authenticate, facultyAndAdmin], createMarks);
router.put('/', [authenticate, facultyAndAdmin], updateMarks);
router.get('/subjects', [authenticate, facultyAndAdmin], getSubjectsWithFaculty);
router.get('/subject', [authenticate, facultyAndAdmin], getMarksBySubject);
router.get('/supplementary/data',authenticate, getSupplementarySubjectsAndStudents);

router.get('/', authenticate, getMarks);
router.get('/consolidated', authenticate, getConsolidatedMarks);
router.get('/supplementary', authenticate, getSupplementaryMarks);
router.get('/subject/display', [authenticate, facultyAndAdmin], getSubjectMarksForDisplay);
router.post('/supplementary/register', authenticate, registerSupplementary);
router.get('/:id', authenticate, getMarkById);

export default router;
