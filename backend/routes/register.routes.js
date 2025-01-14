import express from "express";
import { Student } from "../models/Registers.model.js";
import {
  createRegister,
  getRegisters,
  getRegisterById,
  updateRegister,
  deleteRegister
} from "../controller/register.controller.js";

const router = express.Router();

router.post("/students", createRegister);

// router.post("/teachers", async (req, res) => {
//   try {
//     const newTeacher = new Teacher(req.body);
//     await newTeacher.save();
//     res.status(201).json(newTeacher);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

router.get("/teachers", getRegisters);

router.get("/teachers/:id", getRegisterById);

router.put("/teachers/:id", updateRegister);

router.delete("/teachers/:id", deleteRegister);

router.put("/students/:id/subjects", async (req, res) => {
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