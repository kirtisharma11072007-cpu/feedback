import express from 'express';
import { getAllocationsBySearchCriteria, getStudentsByAllocation, generateSingleReport, getStudentAttendanceReport, getStudentProfile } from '../controller/attendance.controller.js';
import authenticate,{adminOnly,facultyAndAdmin} from '../middleware/adminOnly.js';

const router = express.Router();

router.get('/allocations', authenticate, getAllocationsBySearchCriteria);
router.get('/students', authenticate, getStudentsByAllocation);
router.get('/single-report', authenticate, generateSingleReport);
router.get('/student-report', authenticate, getStudentAttendanceReport);

router.get('/me', authenticate, getStudentProfile);


export default router;
