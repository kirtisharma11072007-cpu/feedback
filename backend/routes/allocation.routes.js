import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
    createAllocation,
    getAllocations,
    getAllocationById,
    updateAllocation,
    deleteAllocation
} from '../controller/allocation.controller.js';

const router = express.Router();

// Protect all allocation routes with authentication
router.post('/', authenticate, createAllocation);
router.get('/', authenticate, getAllocations);
router.get('/:id', authenticate, getAllocationById);
router.put('/:id', authenticate, updateAllocation);
router.delete('/:id', authenticate, deleteAllocation);

export default router;
