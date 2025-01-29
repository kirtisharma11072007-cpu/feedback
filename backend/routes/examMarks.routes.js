import express from 'express';
import authenticate from '../middleware/adminOnly.js';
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

router.post('/', authenticate, createMarks);
router.get('/', authenticate, getMarks);
router.get('/consolidated', authenticate, getConsolidatedMarks);
router.get('/subjects', authenticate, getSubjectsWithFaculty);
router.get('/subject', authenticate, getMarksBySubject);
router.get('/:id', authenticate, getMarkById);
router.put('/:id', authenticate, updateMarks);
router.delete('/:id', authenticate, deleteMarks);

export default router;
