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

// All routes require authentication
router.use(authenticate);

// Routes accessible by all authenticated users (students, faculty, admin)
router.get('/', getInfractions);
router.get('/:id', getInfractionById);

// Routes accessible only by faculty and admin
router.post('/', facultyAndAdmin, createInfraction);
router.put('/:id', facultyAndAdmin, updateInfraction);
router.delete('/:id', facultyAndAdmin, deleteInfraction);

export default router;