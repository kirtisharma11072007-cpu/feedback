import express from "express";
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';
import multer from 'multer';
import { updateDocumentMetadata } from "../controller/metadata.controller.js";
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
  handleFacultyImport, // Add this line
  updateStudentNumbers,
  searchStudents,
  getRegisters,
  searchRegisters,
  assignDefaultSubjects,
  batchUpdateStudentSubjects,
  updatePhoneNumbers,
  refreshToken
} from "../controller/register.controller.js";

import { sendOTPMessage } from "../utils/sms.utils.js";
import bcrypt from 'bcryptjs';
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
    fileSize: 5 * 1024 * 1024
  }
});

router.post("/anonymous-student", createRegister);
router.post("/login", login);
router.post("/refresh-token", authenticate, refreshToken);
router.post("/change-password", authenticate, changePassword);
router.get("/auth/me", authenticate, getCurrentUser);

router.post("/faculty", authenticate, createFaculty);
router.get("/faculty", authenticate, getAllFaculty);
router.get("/faculty/:id", authenticate, facultyAndAdmin, getFacultyById);
router.put("/faculty/:id", authenticate, adminOnly, updateFaculty);
router.delete("/faculty/:id", authenticate, adminOnly, deleteFaculty);
router.get("/faculty/by-designation", authenticate, facultyAndAdmin, getFacultyByDesignation);

router.post('/students/batch-update-subjects', authenticate, batchUpdateStudentSubjects);
router.put("/student-registration/:id/phone-numbers", authenticate, updatePhoneNumbers);

router.get("/students", authenticate, getAllStudents);
router.get("/students/:id", authenticate, getStudentById);
router.put("/students/:id", authenticate, updateStudent);
router.put("/students/:id/subjects", updateStudentSubjects);
router.post("/students/register", authenticate, registerStudent);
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

router.post('/students/:studentId/default-subjects', authenticate, assignDefaultSubjects);

router.get('/registers', authenticate, getRegisters);
router.get('/registers/search', authenticate, searchRegisters);

router.get('/students/:id/subjects', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    const student = await Registers.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // First check existing enrollments
    const enrollments = await SubjectEnrollment.find({
      student_id: id,
      is_deleted: false
    }).populate('subject_id', 'name type');

    // Categorize subjects from enrollments
    const mainSubjects = enrollments
      .filter(e => e.subject_type === 'main')
      .map(e => ({
        subject_id: e.subject_id._id,
        subject_name: e.subject_id.name
      }));

    const electiveSubjects = enrollments
      .filter(e => e.subject_type === 'elective')
      .map(e => ({
        subject_id: e.subject_id._id,
        subject_name: e.subject_id.name
      }));

    return res.json({
      studentId: id,
      studentName: student.fullName || `${student.firstName} ${student.surName}`.trim(),
      subjects: {
        main: mainSubjects,
        elective: electiveSubjects
      }
    });
  } catch (error) {
    console.error('Error fetching student subjects:', error);
    res.status(500).json({
      message: 'Error fetching student subjects',
      error: error.message
    });
  }
});

router.get('/student/subjects', authenticate, async (req, res) => {
  try {
    console.log('Getting student details for:', req.admin.adminId);
    
    const student = await Registers.findById(req.admin.adminId)
      .populate('branch_id', 'name')
      .populate('year_id', 'name') 
      .populate('division_id', 'name')
      .populate('batch_id', 'name');

    if (!student) {
      console.log('Student not found:', req.admin.adminId);
      return res.status(404).json({ 
        message: 'Student not found',
        adminId: req.admin.adminId 
      });
    }

    console.log('Found student:', {
      id: student._id,
      name: student.firstName,
      branch: student.branch_id?.name
    });

    const enrollments = await SubjectEnrollment.find({
      student_id: student._id,
      is_deleted: false
    }).populate('subject_id', 'name');

    console.log('Found enrollments:', enrollments.length);

    if (!student.branch_id || !student.year_id || !student.division_id) {
      return res.status(400).json({
        message: 'Incomplete student profile',
        missing: {
          branch: !student.branch_id,
          year: !student.year_id,
          division: !student.division_id
        }
      });
    }

    const mainSubjects = enrollments
      .filter(e => e.subject_type === 'main')
      .map(e => ({
        subject_id: e.subject_id._id,
        subject_name: e.subject_id.name
      }));

    const electiveSubjects = enrollments
      .filter(e => e.subject_type === 'elective')
      .map(e => ({
        subject_id: e.subject_id._id,
        subject_name: e.subject_id.name
      }));

    const response = {
      _id: student._id,
      name: `${student.firstName} ${student.surName}`.trim(),
      rollNo: student.rollNumber,
      branch: student.branch_id._id,
      branchName: student.branch_id.name, 
      year: student.year_id._id,
      yearName: student.year_id.name,
      division: student.division_id._id,
      divisionName: student.division_id.name,
      batch: student.batch_id?._id,
      batchName: student.batch_id?.name,
      subjects: {
        main: mainSubjects,
        elective: electiveSubjects
      }
    };

    console.log('Sending response:', response);
    res.json(response);
  } catch (error) {
    console.error('Error in /student/subjects:', error);
    res.status(500).json({ 
      message: 'Error fetching student details',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.post("/faculty/import",
  authenticate,
  upload.single('file'),
  async (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    try {
      await handleFacultyImport(req, res);
    } catch (error) {
      next(error);
    }
  }
);

router.post("/forgot-password/verify", async (req, res) => {
  try {
    const { mobileNumber, dob } = req.body;
    
    // Find user by mobile and DOB
    const user = await Registers.findOne({ 
      mobileNumber,
      dob: new Date(dob),
      is_deleted: false 
    });

    if (!user) {
      return res.status(404).json({ message: "No user found with these details" });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000);
    
    // Store OTP and expiry in user document
    user.resetPasswordOTP = otp;
    user.resetPasswordExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    const smsResult = await sendOTPMessage(mobileNumber, otp);

    if (process.env.NODE_ENV === 'production') {
      return res.json({
        message: "OTP sent successfully (Production Mode)",
        otp: otp,
        simulated: true
      });
    }

    // Production mode handling
    if (!smsResult.success) {
      // Reset OTP if SMS failed
      user.resetPasswordOTP = undefined;
      user.resetPasswordExpiry = undefined;
      await user.save();
      
      return res.status(500).json({ 
        message: "Failed to send OTP. Please try again.",
        error: smsResult.error 
      });
    }

    res.json({ message: "OTP sent successfully" });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ 
      message: "Error processing request",
      error: error.message 
    });
  }
});

router.post("/forgot-password/verify-otp", async (req, res) => {
  try {
    const { mobileNumber, otp } = req.body;
    
    const user = await Registers.findOne({
      mobileNumber,
      resetPasswordOTP: otp,
      resetPasswordExpiry: { $gt: Date.now() },
      is_deleted: false
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // OTP verified successfully
    res.json({ message: "OTP verified successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/forgot-password/reset", async (req, res) => {
  try {
    const { mobileNumber, otp, newPassword } = req.body;

    const user = await Registers.findOne({
      mobileNumber,
      resetPasswordOTP: otp,
      resetPasswordExpiry: { $gt: Date.now() },
      is_deleted: false
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Update password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    res.json({ message: "Password reset successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;