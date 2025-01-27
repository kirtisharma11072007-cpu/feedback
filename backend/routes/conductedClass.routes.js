import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
    createConductedClass,
    getConductedClasses,
    updateConductedClass,
    deleteConductedClass,
    getAttendanceDetails // Add this import
} from '../controller/conductedClass.controller.js';

const router = express.Router();

router.post('/', authenticate, createConductedClass);
router.get('/', authenticate, getConductedClasses);
router.get('/:id/attendance', authenticate, getAttendanceDetails); // Add this new route
router.put('/:id', authenticate, updateConductedClass);
router.delete('/:id', authenticate, deleteConductedClass);

export default router;