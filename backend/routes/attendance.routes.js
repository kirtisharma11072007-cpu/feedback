import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import { getAllocationsBySearchCriteria, getStudentsByAllocation } from '../controller/attendance.controller.js';

const router = express.Router();

router.get('/allocations', authenticate, getAllocationsBySearchCriteria);
router.get('/students', authenticate, getStudentsByAllocation);

export default router;
