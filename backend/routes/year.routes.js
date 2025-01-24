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

router.get('/', getYears); // Remove authenticate for GET
router.post('/', authenticate, createYear);
router.get('/:id', authenticate, getYearById);
router.put('/:id', authenticate, updateYear);
router.delete('/:id', authenticate, deleteYear);

export default router;