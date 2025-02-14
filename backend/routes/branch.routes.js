import express from "express";
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import {
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
} from "../controller/branch.controller.js";

const router = express.Router();


// Admin only routes
router.post('/', [authenticate, adminOnly], createBranch);
router.put('/:id', [authenticate, adminOnly], updateBranch);
router.delete('/:id', [authenticate, adminOnly], deleteBranch);

// All authenticated users
router.get('/', authenticate, getBranches);
router.get('/:id', authenticate, getBranchById);

export default router;
