import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
    createYear,
    getYears,
    getYearById,
    updateYear,
    deleteYear,
} from '../controller/year.controller.js';

const router = express.Router();

router.post('/', authenticate, createYear);
router.get('/', authenticate, getYears);
router.get('/:id', authenticate, getYearById);
router.put('/:id', authenticate, updateYear);
router.delete('/:id', authenticate, deleteYear);

export default router;