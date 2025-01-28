import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import { 
    getAllocationsBySearchCriteria, 
    getStudentsByAllocation, 
    generateSingleReport
} from '../controller/attendance.controller.js';

const router = express.Router();

router.get('/allocations', authenticate, getAllocationsBySearchCriteria);
router.get('/students', authenticate, getStudentsByAllocation);
router.get('/single-report', generateSingleReport);

export default router;
