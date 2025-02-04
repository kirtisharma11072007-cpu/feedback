import express from "express";
import authenticate from '../middleware/adminOnly.js';
import {
  createRegister,
  createTeacher,
  getRegisterById,
  updateRegister,
  deleteRegister,
  updateStudentSubjects,
  getByDesignation,
  login,
  changePassword,
  getTeachers
} from "../controller/register.controller.js";

const router = express.Router();

// Admin routes
router.post("/login", login);  // Changed from "/api/registers/login"
router.post("/change-password", authenticate, changePassword);

// Register routes
router.post("/students", createRegister);
router.put("/students/:id/subjects", updateStudentSubjects);

router.post("/teachers", authenticate, createTeacher);
router.get("/teachers", getTeachers); // Remove authenticate middleware temporarily
router.get("/teachers/:id", authenticate, getRegisterById);
router.put("/teachers/:id", authenticate, updateRegister);
router.delete("/teachers/:id", authenticate, deleteRegister);

router.get('/by-designation', getByDesignation);

export default router;