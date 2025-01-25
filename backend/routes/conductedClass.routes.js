import express from 'express';
import authenticate from '../middleware/adminOnly.js';
import {
    createConductedClass,
    getConductedClasses,
    updateConductedClass,
    deleteConductedClass
} from '../controller/conductedClass.controller.js';

const router = express.Router();

router.post('/', authenticate, createConductedClass);
router.get('/', authenticate, getConductedClasses);
router.put('/:id', authenticate, updateConductedClass);
router.delete('/:id', authenticate, deleteConductedClass);

export default router;