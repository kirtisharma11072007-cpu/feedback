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

// Public GET routes
router.get("/", getDivisions);
router.get("/:id", getDivisionById);

// Admin only routes - keep authentication
router.post('/', [authenticate, adminOnly], createDivision);
router.put('/:id', [authenticate, adminOnly], updateDivision);
router.delete('/:id', [authenticate, adminOnly], deleteDivision);

export default router;
