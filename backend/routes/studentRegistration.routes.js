import express from 'express';
import { validateStudentRegistration } from '../middleware/validateStudent.js';
import {
    registerStudent,
    checkUsernameAvailability,
    getStudentByRollNumber,
    updateStudentRegistration,
    deleteStudentRegistration
} from '../controller/studentRegistration.controller.js';
import authenticate from '../middleware/adminOnly.js';

const router = express.Router();

// Public routes
router.get('/check-username/:username', checkUsernameAvailability);

// Protected routes
router.post('/register', authenticate, validateStudentRegistration, registerStudent);
router.get('/:rollNumber', authenticate, getStudentByRollNumber);
router.put('/:id', authenticate, validateStudentRegistration, updateStudentRegistration);
router.delete('/:id', authenticate, deleteStudentRegistration);

export default router;
