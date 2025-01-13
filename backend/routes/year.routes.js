import express from 'express';
import {
    createYear,
    getYears,
    getYearById,
    updateYear,
    deleteYear,
} from '../controller/year.controller.js';
const router = express.Router();

router.post('/', createYear);

router.get('/', getYears);

router.get('/:id', getYearById);

router.put('/:id', updateYear);

router.delete('/:id', deleteYear);

export default router;  