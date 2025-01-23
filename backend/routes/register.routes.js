import express from "express";
import authenticate from '../middleware/adminOnly.js';
import { Student } from "../models/Registers.model.js";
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

router.post("/students", authenticate, createRegister);

router.post("/teachers", authenticate, createTeacher);

router.get("/teachers", getRegisters); // Remove authenticate middleware

router.get("/teachers/:id", authenticate, getRegisterById);

router.put("/teachers/:id", authenticate, updateRegister);

router.delete("/teachers/:id", authenticate, deleteRegister);

router.put("/students/:id/subjects", authenticate, updateStudentSubjects);

export default router;