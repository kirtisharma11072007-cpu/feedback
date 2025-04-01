import express from 'express';
import { getAllocationsBySearchCriteria, getStudentsByAllocation, generateSingleReport, getStudentAttendanceReport, getStudentProfile } from '../controller/attendance.controller.js';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';

const router = express.Router();

// Place /me route first to avoid path conflicts
router.get('/me', authenticate, getStudentProfile);

router.get('/allocations', authenticate, getAllocationsBySearchCriteria);
router.get('/students', authenticate, getStudentsByAllocation);
router.get('/single-report', authenticate, generateSingleReport);
router.get('/student-report', authenticate, getStudentAttendanceReport);

export default router;
