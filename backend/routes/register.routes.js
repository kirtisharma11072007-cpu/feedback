import express from "express";
import authenticate from '../middleware/adminOnly.js';
import multer from 'multer';
import { validateStudentRegistration } from '../middleware/validateStudent.js';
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
  getTeachers,
  registerStudent,
  checkUsername,
  getAllStudents,
  getStudentById,
  updateStudent,
  handleStudentImport,
  searchStudents
} from "../controller/register.controller.js";

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Auth routes
router.post("/login", login);
router.post("/change-password", authenticate, changePassword);

// Student routes
router.get("/student-registration/search", authenticate, searchStudents);
router.post("/students", createRegister);
router.get("/students", authenticate, getAllStudents);
router.get("/students/:id", authenticate, getStudentById);
router.put("/students/:id", authenticate, validateStudentRegistration, updateStudent);
router.put("/students/:id/subjects", updateStudentSubjects);
router.post("/students/register", authenticate, validateStudentRegistration, registerStudent);
router.post("/students/import", authenticate, upload.single('file'), handleStudentImport);
router.get("/students/check-username/:username", checkUsername); // Add this line above other student routes
router.get("/check-username/:username", checkUsername); // Confirm this route exists

// Teacher routes
router.get("/teachers", getTeachers); // This will now be accessible at /api/teachers
router.post("/teachers", authenticate, createTeacher);
router.get("/teachers/:id", authenticate, getRegisterById);
router.put("/teachers/:id", authenticate, updateRegister);
router.delete("/teachers/:id", authenticate, deleteRegister);

// General routes
router.get('/by-designation', getByDesignation);

export default router;