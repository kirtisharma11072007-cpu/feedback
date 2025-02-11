import express from "express";
import authenticate from '../middleware/adminOnly.js';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { validateStudentRegistration } from '../middleware/validateStudent.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import Registers from '../models/Registers.model.js';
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
  getAllStudents,
  getStudentById,
  updateStudent,
  handleStudentImport,
  searchStudents
} from "../controller/register.controller.js";

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

router.post("/login", login);
router.post("/auth/change-password", authenticate, changePassword); 
router.get("/auth/me", authenticate, async (req, res) => {
  try {
    const user = await Registers.findById(req.admin.adminId)
      .populate('designation_id', 'name')
      .select('-password');
      
    res.json({
      adminId: user._id,
      role: req.admin.role,
      designation: user.designation_id?.name,
      email: user.email
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/student-registration/search", authenticate, searchStudents);
router.post("/student-registration/import", 
  authenticate, 
  upload.single('file'),
  async (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    try {
      await handleStudentImport(req, res);
    } catch (error) {
      next(error);
    }
  }
);

router.get('/students/:id/enrollments', authenticate, async (req, res) => {
  try {
    const studentId = req.params.id;
    const enrollments = await SubjectEnrollment.find({
      student_id: studentId,
      is_deleted: false
    }).populate('subject_id', 'name').lean();

    res.json(enrollments);
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching student enrollments',
      error: error.message
    });
  }
});

router.post("/students", createRegister);
router.get("/students", authenticate, getAllStudents);
router.get("/students/:id", authenticate, getStudentById);
router.put("/students/:id", authenticate, validateStudentRegistration, updateStudent);
router.put("/students/:id/subjects", updateStudentSubjects);
router.post("/students/register", authenticate, validateStudentRegistration, registerStudent);

router.get("/teachers", getTeachers); 
router.post("/teachers", authenticate, createTeacher);
router.get("/teachers/:id", authenticate, getRegisterById);
router.put("/teachers/:id", authenticate, updateRegister);
router.delete("/teachers/:id", authenticate, deleteRegister);

router.get('/by-designation', getByDesignation);

export default router;