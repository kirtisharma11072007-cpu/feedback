import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
    getAbsentRecords,
    updateAbsentRecord,
    deleteAbsentRecord,
    getAbsentStudentStats
} from '../controller/absent.controller.js';

const router = express.Router();

router.get('/', authenticate, getAbsentRecords);
router.get('/stats', authenticate, getAbsentStudentStats);
router.put('/:id', authenticate, updateAbsentRecord);
router.delete('/:id', authenticate, deleteAbsentRecord);

export default router;