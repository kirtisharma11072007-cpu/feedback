import express from 'express';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import {
    createInfraction,
    getInfractions,
    getInfractionById,
    updateInfraction,
    deleteInfraction
} from '../controller/infraction.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getInfractions);
router.get('/:id', getInfractionById);

router.post('/', facultyAndAdmin, createInfraction);
router.put('/:id', facultyAndAdmin, updateInfraction);
router.delete('/:id', facultyAndAdmin, deleteInfraction);

export default router;