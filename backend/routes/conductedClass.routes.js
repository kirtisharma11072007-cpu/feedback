import express from 'express';
import {
  createConductedClass,
  getConductedClasses,
  updateConductedClass,
  deleteConductedClass,
  getAttendanceDetails
} from '../controller/conductedClass.controller.js';
import authenticate from '../middleware/adminOnly.js';

const router = express.Router();

router.post('/', authenticate, createConductedClass);
router.get('/', authenticate, getConductedClasses);
router.get('/:id/attendance', authenticate, getAttendanceDetails); // Add this route
router.put('/:id', authenticate, updateConductedClass);
router.delete('/:id', authenticate, deleteConductedClass);

export default router;