import express from "express";
import authenticate from '../middleware/adminOnly.js';
import {
  createRegister,
  createTeacher,
  getRegisters,
  getRegisterById,
  updateRegister,
  deleteRegister,
  updateStudentSubjects
} from "../controller/register.controller.js";

const router = express.Router();

router.post("/students", createRegister);
router.put("/students/:id/subjects", updateStudentSubjects);

router.post("/teachers", authenticate, createTeacher);
router.get("/teachers", getRegisters);
router.get("/teachers/:id", authenticate, getRegisterById);
router.put("/teachers/:id", authenticate, updateRegister);
router.delete("/teachers/:id", authenticate, deleteRegister);

export default router;