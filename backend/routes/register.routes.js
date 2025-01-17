import express from "express";
import authenticate from '../middleware/adminOnly.js';
import { Student } from "../models/Registers.model.js";
import {
  createRegister,
  createTeacher,
  getRegisters,
  getRegisterById,
  updateRegister,
  deleteRegister
} from "../controller/register.controller.js";

const router = express.Router();

router.post("/students", authenticate, createRegister);

router.post("/teachers", authenticate, createTeacher);

router.get("/teachers", getRegisters); // Remove authenticate middleware

router.get("/teachers/:id", authenticate, getRegisterById);

router.put("/teachers/:id", authenticate, updateRegister);

router.delete("/teachers/:id", authenticate, deleteRegister);

router.put("/students/:id/subjects", authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { subjects } = req.body;
    
    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      { subjects },
      { new: true }
    );
    
    if (!updatedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    res.json(updatedStudent);
  } catch (error) {
    console.error('Error updating student subjects:', error);
    res.status(500).json({ message: 'Error updating student subjects' });
  }
});

export default router;