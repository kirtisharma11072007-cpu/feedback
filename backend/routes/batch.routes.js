import express from 'express';
import authenticate,{ adminOnly,facultyAndAdmin} from '../middleware/adminOnly.js';
import {
    createBatch,
    getBatches,
    getBatchById,
    updateBatch,
    deleteBatch
} from '../controller/batch.controller.js';

const router = express.Router();

router.get('/', authenticate, getBatches);
router.get('/:id', authenticate, getBatchById);
// Admin only routes 
router.post('/', [authenticate,adminOnly], createBatch);
router.put('/:id', [authenticate,adminOnly], updateBatch);
router.delete('/:id', [authenticate,adminOnly], deleteBatch);

export default router;


