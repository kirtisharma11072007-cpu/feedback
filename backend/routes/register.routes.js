import express from "express";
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

export default router;