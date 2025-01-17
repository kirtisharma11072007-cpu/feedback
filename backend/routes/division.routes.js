import express from "express";
import authenticate from "../middleware/adminOnly.js";
import {
    createDivision,
    getDivisions,
    getDivisionById,
    updateDivision,
    deleteDivision
} from "../controller/division.controller.js";

const router = express.Router();

router.post("/", authenticate, createDivision);
router.get("/", authenticate, getDivisions);
router.get("/:id", authenticate, getDivisionById);
router.put("/:id", authenticate, updateDivision);
router.delete("/:id", authenticate, deleteDivision);

export default router;
