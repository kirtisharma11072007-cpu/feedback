import express from "express";
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import multer from 'multer';
import { updateDocumentMetadata } from "../controller/metadata.controller.js";
import { validateStudentRegistration } from '../middleware/validateStudent.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import Registers from '../models/Registers.model.js';
import {
  createRegister,
  createFaculty,
  updateStudentSubjects,
  getFacultyByDesignation,
  login,
  getCurrentUser,
  changePassword,
  getAllFaculty,
  getFacultyById,
  updateFaculty,
  deleteFaculty,
  registerStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudentRegistration,
  handleStudentImport,
  updateStudentNumbers,
  searchStudents,
  getRegisters,
  searchRegisters
} from "../controller/register.controller.js";

const router = express.Router();

// Multer configuration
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
    fileSize: 5 * 1024 * 1024
  }
});

router.post("/login", login);
router.post("/change-password", authenticate, changePassword);
router.get("/auth/me", authenticate, getCurrentUser);

router.post("/faculty", authenticate, adminOnly, createFaculty);
router.get("/faculty", authenticate, getAllFaculty);
router.get("/faculty/:id", authenticate, facultyAndAdmin, getFacultyById);
router.put("/faculty/:id", authenticate, adminOnly, updateFaculty);
router.delete("/faculty/:id", authenticate, adminOnly, deleteFaculty);
router.get("/faculty/by-designation", authenticate, facultyAndAdmin, getFacultyByDesignation);

// Existing student routes - keeping as is
router.get("/students", authenticate, getAllStudents);
router.get("/students/:id", authenticate, getStudentById);
router.put("/students/:id", authenticate, validateStudentRegistration, updateStudent);
router.put("/students/:id/subjects", updateStudentSubjects);
router.post("/students/register", authenticate, validateStudentRegistration, registerStudent);
router.delete("/student-registration/:id", authenticate, deleteStudentRegistration);
router.put("/student-registration/:id/numbers", authenticate, updateStudentNumbers);
router.put("/student-registration/:id", authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, surName, fullName, fatherName, motherName, changedFields } = req.body;

    const student = await Registers.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    let hasChanges = false;

    if (changedFields) {
      if (changedFields.firstName && firstName !== student.firstName) {
        updateData.firstName = firstName?.trim();
        hasChanges = true;
      }

      if (changedFields.surName && surName !== student.surName) {
        updateData.surName = surName?.trim();
        hasChanges = true;
      }

      if (changedFields.fullName && fullName !== student.fullName) {
        updateData.fullName = fullName?.trim();
        hasChanges = true;
      }

      if (changedFields.fatherName && fatherName !== student.fatherName) {
        updateData.fatherName = fatherName?.trim();
        hasChanges = true;
      }

      if (changedFields.motherName && motherName !== student.motherName) {
        updateData.motherName = motherName?.trim();
        hasChanges = true;
      }
    }

    if (hasChanges) {
      const updatedStudent = await Registers.findByIdAndUpdate(
        id,
        updateData,
        { new: true }
      ).select('-password');

      res.json({
        message: 'Student names updated successfully',
        student: updatedStudent,
        changedFields
      });
    } else {
      // Return current data if no changes
      res.json({
        message: 'No changes detected',
        student,
        changedFields: {}
      });
    }
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({
      message: 'Error updating student',
      error: error.message
    });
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

router.get('/registers', authenticate, getRegisters);
router.get('/registers/search', authenticate, searchRegisters);

export default router;