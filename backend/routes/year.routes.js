import express from 'express';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';
import {
    createYear,
    getYears,
    getYearById,
    updateYear,
    deleteYear
} from '../controller/year.controller.js';

const router = express.Router();

// Admin only routes
router.post('/', [authenticate, adminOnly], createYear);
router.put('/:id', [authenticate, adminOnly], updateYear);
router.delete('/:id', [authenticate, adminOnly], deleteYear);

// All authenticated users
router.get('/', authenticate, getYears);
router.get('/:id', authenticate, getYearById);

export default router;