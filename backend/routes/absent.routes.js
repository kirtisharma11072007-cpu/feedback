import express from 'express';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import {
    getAbsentRecords,
    updateAbsentRecord,
    deleteAbsentRecord,
    getAbsentStudentStats
} from '../controller/absent.controller.js';

const router = express.Router();

router.get('/', authenticate, getAbsentRecords);
router.get('/stats', authenticate, getAbsentStudentStats);
// Faculty and Admin routes
router.put('/:id', [authenticate, facultyAndAdmin], updateAbsentRecord);
router.delete('/:id', [authenticate, facultyAndAdmin], deleteAbsentRecord);

export default router;