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


// Public GET routes
router.get('/', getBranches);
router.get('/:id', getBranchById);

// Admin only routes - keep authentication
router.post('/', [authenticate, adminOnly], createBranch);
router.put('/:id', [authenticate, adminOnly], updateBranch);
router.delete('/:id', [authenticate, adminOnly], deleteBranch);


export default router;
