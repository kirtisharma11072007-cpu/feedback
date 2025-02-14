import express from "express";
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import {
    createDivision,
    getDivisions,
    getDivisionById,
    updateDivision,
    deleteDivision
} from "../controller/division.controller.js";

const router = express.Router();

// Admin only routes - full control over divisions
router.post('/', [authenticate, adminOnly], createDivision);
router.put('/:id', [authenticate, adminOnly], updateDivision);
router.delete('/:id', [authenticate, adminOnly], deleteDivision);

// Routes accessible by all authenticated users (admin, faculty, students)
router.get("/",authenticate, getDivisions);
router.get("/:id", authenticate, getDivisionById);

export default router;
