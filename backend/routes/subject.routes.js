import express from 'express';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';
import {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
  getSubjectsByBranch,
} from '../controller/subject.controller.js';

const router = express.Router();

// Get subjects by branch
router.get('/branch/:branchId', authenticate, getSubjectsByBranch);

// Public route
router.get('/', getSubjects);

// Admin only routes
router.post('/', [authenticate, adminOnly], createSubject);
router.put('/:id', [authenticate, adminOnly], updateSubject);
router.delete('/:id', [authenticate, adminOnly], deleteSubject);

// Authenticated users only
router.get('/:id', authenticate, getSubjectById);

export default router;