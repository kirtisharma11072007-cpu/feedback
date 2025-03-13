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

// Public GET routes
router.get('/', getBatches);
router.get('/:id', getBatchById);

// Admin only routes - keep authentication
router.post('/', [authenticate,adminOnly], createBatch);
router.put('/:id', [authenticate,adminOnly], updateBatch);
router.delete('/:id', [authenticate,adminOnly], deleteBatch);

export default router;


