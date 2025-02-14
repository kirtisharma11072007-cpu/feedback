import express from 'express';
import {
  createConductedClass,
  getConductedClasses,
  updateConductedClass,
  deleteConductedClass,
  getAttendanceDetails
} from '../controller/conductedClass.controller.js';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';

const router = express.Router();

// All authenticated users
router.get('/', authenticate, getConductedClasses);
router.get('/:id/attendance', authenticate, getAttendanceDetails);  // Fixed typo from 'attendence' to 'attendance'

// Faculty and Admin routes
router.post('/', [authenticate, facultyAndAdmin], createConductedClass);
router.put('/:id', [authenticate, facultyAndAdmin], updateConductedClass);
router.delete('/:id', [authenticate, facultyAndAdmin], deleteConductedClass);

export default router;