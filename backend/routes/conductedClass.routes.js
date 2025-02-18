import express from 'express';
import {
  createConductedClass,
  getConductedClasses,
  updateConductedClass,
  deleteConductedClass,
  getAttendanceDetails,
  getProctorNotes
} from '../controller/conductedClass.controller.js';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';

const router = express.Router();

// Modified to handle role-based access
router.get('/proctor-notes', authenticate, getProctorNotes);  // Keep this as the first route
router.get('/', authenticate, getConductedClasses);
router.get('/:id/attendance', authenticate, getAttendanceDetails);  // Fixed typo from 'attendence' to 'attendance'

// Faculty and Admin routes
router.post('/', [authenticate, facultyAndAdmin], createConductedClass);
router.put('/:id', [authenticate, facultyAndAdmin], updateConductedClass);
router.delete('/:id', [authenticate, facultyAndAdmin], deleteConductedClass);

export default router;