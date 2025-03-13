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

// Public GET routes
router.get('/', getYears);
router.get('/:id', getYearById);

// Admin only routes - keep authentication
router.post('/', [authenticate, adminOnly], createYear);
router.put('/:id', [authenticate, adminOnly], updateYear);
router.delete('/:id', [authenticate, adminOnly], deleteYear);

export default router;