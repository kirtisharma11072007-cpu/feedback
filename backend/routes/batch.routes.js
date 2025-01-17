import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
    createBatch,
    getBatches,
    getBatchById,
    updateBatch,
    deleteBatch
} from '../controller/batch.controller.js';

const router = express.Router();

router.get('/', getBatches);
router.get('/:id', getBatchById);
router.post('/', authenticate, createBatch);
router.put('/:id', authenticate, updateBatch);
router.delete('/:id', authenticate, deleteBatch);

export default router;


