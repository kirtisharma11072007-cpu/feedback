import mongoose from "mongoose";
import bcrypt from 'bcryptjs';
import jwt from "jsonwebtoken";
import Register from '../models/Registers.model.js';
import Designation from "../models/Designation.model.js"
import Registers from "../models/Registers.model.js";
import Subject from "../models/Subject.model.js";
import SubjectEnrollment from "../models/SubjectEnrollment.model.js";
import Branch from "../models/Branch.model.js";
import Year from "../models/Year.model.js";
import Division from "../models/Division.model.js";
import Batch from "../models/Batch.model.js";
import XLSX from 'xlsx';
import { updateDocumentMetadata, initializeMetadata } from "./metadata.controller.js";
import { generateAccessToken, generateRefreshToken } from '../utils/generateTokens.js';
import ExamMarks from '../models/ExamMarks.model.js';
import ConductedClass from '../models/ConductedClass.model.js';
import rateLimit from 'express-rate-limit';
import csrf from 'csurf';

export const refreshTokenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per windowMs
  message: { message: 'Too many refresh attempts, please try again later' }
});

const generateRandomString = (length) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const assignDefaultSubjects = async (req, res) => {
  try {
    const { studentId } = req.params;

    // Check if student exists
    const student = await Registers.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check if student already has subject enrollments
    const existingEnrollments = await SubjectEnrollment.find({
      student_id: studentId,
      is_deleted: false
    });

    if (existingEnrollments.length > 0) {
      return res.status(400).json({
        message: 'Student already has subject enrollments',
        count: existingEnrollments.length
      });
    }

    // Find main subjects for this student's branch/year
    const mainSubjects = await Subject.find({
      type: 'main',
      is_deleted: false
    }).limit(5); // Assign a reasonable number of main subjects

    if (mainSubjects.length === 0) {
      return res.status(404).json({ message: 'No main subjects found in the system' });
    }

    // Create enrollments
    const enrollments = mainSubjects.map(subject => ({
      student_id: studentId,
      subject_id: subject._id,
      subject_name: subject.name,
      subject_type: 'main',
      compulsion: 'required',
      category: 'theory',
      branch_id: student.branch_id,
      year_id: student.year_id,
      division_id: student.division_id,
      batch_id: student.batch_id,
      metadata: initializeMetadata(req),
      is_disabled: false,
      is_deleted: false
    }));

    const createdEnrollments = await SubjectEnrollment.insertMany(enrollments);

    res.json({
      message: 'Default subjects assigned successfully',
      enrollments: createdEnrollments.length,
      subjects: mainSubjects.map(s => s.name)
    });

  } catch (error) {
    console.error('Error assigning default subjects:', error);
    res.status(500).json({
      message: 'Error assigning default subjects',
      error: error.message
    });
  }
};

export const createRegister = async (req, res) => {
  try {
    const guestDesignation = await Designation.findOne({
      name: { $regex: new RegExp('^guest$', 'i') },
      is_deleted: false
    });

    if (!guestDesignation) {
      console.log('Available designations:', await Designation.find({}).lean());
      return res.status(400).json({ message: 'Guest designation not found' });
    }

    const {
      name,
      rollNumber,
      universityRollNumber,
      branch_id,
      year_id,
      division_id,
      batch_id,
      subjects
    } = req.body;


    // Create student with only required fields
    const randomString = generateRandomString(8);
    const anonymousEmail = `${name.toLowerCase().replace(/\s+/g, '')}_${randomString}@kanbro.in`;
    const randomPassword = generateRandomString(12);

    // Create metadata for anonymous student
    const anonymousMetadata = {
      created_at: new Date(),
      created_by: 'anonymous',
      updated_at: new Date(),
      updated_by: 'anonymous',
      is_anonymous: true
    };

    // Create student with only required fields
    const studentData = {
      fullName: name,
      rollNumber,
      universityRollNumber,
      email: anonymousEmail,
      password: randomPassword,
      designation_id: guestDesignation._id,
      branch_id,
      year_id,
      division_id,
      batch_id,
      subject_ids: [...(subjects.main || []), ...(subjects.elective || [])].map(s => s.subject_id),
      metadata: anonymousMetadata,
      is_disabled: false,
      is_deleted: false
    };

    const newStudent = await Registers.create(studentData);

    // Create subject enrollments with anonymous metadata
    if (subjects) {
      const enrollmentPromises = [];

      if (subjects.main) {
        enrollmentPromises.push(...subjects.main.map(subject => ({
          student_id: newStudent._id,
          subject_id: subject.subject_id,
          subject_name: subject.subject_name,
          subject_type: 'main',
          compulsion: 'required',
          category: 'theory',
          branch_id,
          year_id,
          division_id,
          batch_id,
          metadata: anonymousMetadata,
          is_disabled: false,
          is_deleted: false
        })));
      }

      if (subjects.elective) {
        enrollmentPromises.push(...subjects.elective.map(subject => ({
          student_id: newStudent._id,
          subject_id: subject.subject_id,
          subject_name: subject.subject_name,
          subject_type: 'elective',
          compulsion: 'optional',
          category: 'practical',
          branch_id,
          year_id,
          division_id,
          batch_id,
          metadata: anonymousMetadata,
          is_disabled: false,
          is_deleted: false
        })));
      }

      if (enrollmentPromises.length > 0) {
        await SubjectEnrollment.insertMany(enrollmentPromises);
      }
    }

    res.status(201).json(newStudent);
  } catch (error) {
    console.error('Error creating anonymous student:', error);
    res.status(500).json({
      message: 'Error creating anonymous student',
      error: error.message
    });
  }
};

export const getRegisters = async (req, res) => {
  try {
    const { designation_id } = req.query;
    const query = { is_deleted: false };

    if (designation_id) {
      query.designation_id = designation_id;
    }

    const registers = await Register.find(query)
      .populate('designation_id', 'name')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate('subject_ids', 'name');

    res.json(registers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateStudentSubjects = async (req, res) => {
  try {
    const { id } = req.params;
    const { subjects } = req.body;

    const updatedStudent = await Register.findByIdAndUpdate(
      id,
      { $set: { subjects } },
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
};

// export const login = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     console.log('Login attempt:', { email, hasPassword: !!password });

//     const user = await Registers.findOne({ email })
//       .populate('designation_id', 'name')
//       .select('+password');

//     if (!user) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     console.log('Found user:', {
//       email: user.email,
//       hasHashedPassword: user.password?.startsWith('$2a$'),
//       designation: user.designation_id?.name
//     });

//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) {
//       console.log('Password mismatch for:', {
//         email: user.email,
//         designation: user.designation_id?.name
//       });
//       return res.status(401).json({ message: "Invalid credentials" });
//     }

//     const role = user.designation_id.name.toLowerCase() === 'faculty'
//       ? 'faculty'
//       : user.designation_id.name.toLowerCase() === 'student'
//         ? 'student'
//         : 'admin';

//     const token = jwt.sign(
//       { adminId: user._id, designation_id: user.designation_id, role },
//       process.env.JWT_SECRET,
//       { expiresIn: "6h" }
//     );

//     res.json({
//       token,
//       role,
//       email: user.email,
//       designation: user.designation_id.name,
//       userId: user._id,
//       message: "Login successful"
//     });
//   } catch (error) {
//     console.error("Login error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };



export const login = async (req, res) => {
  try {
    const { mobileNumber, password } = req.body;

    const user = await Registers.findOne({ mobileNumber })
      .populate('designation_id', 'name')
      .select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const role = user.designation_id.name.toLowerCase() === 'faculty'
      ? 'faculty'
      : user.designation_id.name.toLowerCase() === 'student'
        ? 'student'
        : 'admin';

    // Generate tokens
    const accessToken = generateAccessToken(user, role);
    const refreshToken = generateRefreshToken(user, role);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/api/refresh-token'
    });

    res.json({
      accessToken,
      role,
      mobileNumber: user.mobileNumber,
      designation: user.designation_id.name,
      userId: user._id,
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    
    if (!refreshToken) {
      return res.status(401).json({ 
        message: "No refresh token provided",
        code: "TOKEN_MISSING"
      });
    }

    // Verify CSRF token
    if (!req.headers['x-xsrf-token']) {
      return res.status(403).json({ 
        message: "CSRF token missing",
        code: "CSRF_MISSING"
      });
    }

    try {
      const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      const user = await Registers.findById(decoded.adminId)
        .populate("designation_id", "name")
        .select("-password");

      if (!user) {
        res.clearCookie('refreshToken');
        return res.status(404).json({ 
          message: "User not found",
          code: "USER_NOT_FOUND"
        });
      }

      const role = user.designation_id.name.toLowerCase() === "faculty"
        ? "faculty"
        : user.designation_id.name.toLowerCase() === "student"
          ? "student"
          : "admin";

      // Generate new tokens
      const accessToken = generateAccessToken(user, role);
      const newRefreshToken = generateRefreshToken(user, role);

      // Update refresh token
      res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/refresh-token'
      });

      res.json({
        accessToken,
        message: "Token refreshed successfully"
      });

    } catch (jwtError) {
      res.clearCookie('refreshToken');
      return res.status(401).json({
        message: "Invalid refresh token",
        code: "INVALID_TOKEN",
        error: process.env.NODE_ENV === 'development' ? jwtError.message : undefined
      });
    }
  } catch (error) {
    console.error("Token refresh error:", error);
    res.clearCookie('refreshToken');
    res.status(500).json({ 
      message: "Server error",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    const user = await Registers.findById(req.admin.adminId)
      .populate('designation_id', 'name')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // For students, fetch their subject enrollments
    if (req.admin.role === 'student') {
      const enrollments = await SubjectEnrollment.find({
        student_id: user._id,
        is_deleted: false
      }).populate('subject_id', 'name type');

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

      user.subjects = {
        main: mainSubjects,
        elective: electiveSubjects
      };
    }

    res.json({
      user,
      role: req.admin.role,
      designation: user.designation_id?.name,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const changePassword = async (req, res) => {
  console.log('Change password endpoint hit');

  try {
    console.log('Password change request received:', {
      userId: req.admin.adminId,
      hasOldPassword: !!req.body.oldPassword,
      hasNewPassword: !!req.body.newPassword
    });

    const { oldPassword, newPassword } = req.body;
    const userId = req.admin.adminId;

    if (!oldPassword || !newPassword) {
      console.log('Missing password data:', { oldPassword: !!oldPassword, newPassword: !!newPassword });
      return res.status(400).json({
        success: false,
        message: 'Both old and new passwords are required'
      });
    }

    const user = await Registers.findById(userId).select('+password');
    console.log('User found:', {
      found: !!user,
      hasPasswordField: !!user?.password,
      userId: userId
    });

    if (!user) {
      console.log('User not found:', userId);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const isOldPasswordValid = await bcrypt.compare(oldPassword, user.password);
    console.log('Password verification:', {
      isValid: isOldPasswordValid,
      userId: userId
    });

    if (!isOldPasswordValid) {
      console.log('Invalid old password for user:', userId);
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      console.log('New password same as old password:', userId);
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    // Hash and update password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    console.log('Password successfully changed for user:', userId);

    return res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Password change error:', {
      error: error.message,
      userId: req.admin?.adminId,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      message: 'Error changing password',
      error: error.message
    });
  }
};

export const createFaculty = async (req, res) => {
  try {
    const {
      firstName, surName, fullName, email, password,
      dob, gender, age, motherTongue, bloodGroup,
      nationality, religion, caste, category,
      aadharNumber, panNumber, mobileNumber,
      alternateNumbers, alternateEmails, smsNumbers,
      permanentAddress, temporaryAddress,
      department, designation_id
    } = req.body;

    if (!firstName || !surName || !email || !password || !mobileNumber || !designation_id) {
      return res.status(400).json({ message: 'Missing required fields' });
    };

    const existingFaculty = await Registers.findOne({
      email,
      is_deleted: false
    });

    if (existingFaculty) {
      return res.status(400).json({ message: 'Faculty with this email already exists' });
    }

    // Create the faculty with raw password, let the pre-save middleware handle hashing
    const facultyData = {
      firstName, surName, fullName,
      email, password, // The pre-save middleware will hash this
      dob: dob ? new Date(dob) : undefined,
      gender, age, motherTongue, bloodGroup,
      nationality: nationality || 'Indian',
      religion, caste, category,
      aadharNumber, panNumber, mobileNumber,
      alternateNumbers: alternateNumbers || [],
      alternateEmails: alternateEmails || [],
      smsNumbers: smsNumbers || [mobileNumber],
      permanentAddress, temporaryAddress,
      department, designation_id,
      metadata: initializeMetadata(req),
      is_disabled: false,
      is_deleted: false
    };

    const newFaculty = await Registers.create(facultyData);

    // Verify the password was hashed
    console.log('Faculty creation password check:', {
      email: newFaculty.email,
      hashedPassword: newFaculty.password.startsWith('$2a$'),
      passwordPrefix: newFaculty.password.substring(0, 4)
    });

    // Return response without password
    const faculty = await Registers.findById(newFaculty._id)
      .populate('designation_id', 'name')
      .select('-password');

    res.status(201).json(faculty);
  } catch (error) {
    console.error('Create faculty error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getAllFaculty = async (req, res) => {
  try {
    const facultyDesignation = await Designation.findOne({
      name: { $regex: new RegExp("faculty", "i") },
      is_deleted: false
    });

    if (!facultyDesignation) {
      return res.status(404).json({ message: 'Faculty designation not found' });
    }

    const faculty = await Registers.find({
      designation_id: facultyDesignation._id,
      is_deleted: false,
      is_disabled: false
    })
      .populate('designation_id', 'name')
      .populate('subject_ids', 'name subject_code')
      .select('fullName firstName surName name subject_ids mobileNumber') // Added mobileNumber
      .lean();

    console.log('Faculty found:', faculty.length);
    console.log('Sample faculty data:', faculty[0]);

    res.json(faculty);
  } catch (error) {
    console.error('Get faculty error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getFacultyById = async (req, res) => {
  try {
    const faculty = await Registers.findOne({
      _id: req.params.id,
      is_deleted: false
    })
      .populate('designation_id', 'name')
      .select('-password');

    if (!faculty) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    res.json(faculty);
  } catch (error) {
    console.error('Get faculty by ID error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const updateFaculty = async (req, res) => {
  try {
    const faculty = await Registers.findById(req.params.id);
    if (!faculty) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    const updateData = {
      ...req.body,
      metadata: updateDocumentMetadata(req, faculty.metadata)
    };

    // Handle array fields
    if (updateData.alternateNumbers) {
      updateData.alternateNumbers = Array.isArray(updateData.alternateNumbers)
        ? updateData.alternateNumbers
        : [updateData.alternateNumbers];
    }
    if (updateData.alternateEmails) {
      updateData.alternateEmails = Array.isArray(updateData.alternateEmails)
        ? updateData.alternateEmails
        : [updateData.alternateEmails];
    }
    if (updateData.smsNumbers) {
      updateData.smsNumbers = Array.isArray(updateData.smsNumbers)
        ? updateData.smsNumbers
        : [updateData.smsNumbers];
    }

    // If password is being updated
    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    }

    const updatedFaculty = await Registers.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    )
      .populate('designation_id', 'name')
      .select('-password');

    res.json(updatedFaculty);
  } catch (error) {
    console.error('Update faculty error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteFaculty = async (req, res) => {
  try {
    const faculty = await Registers.findById(req.params.id);
    if (!faculty) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    const updateData = {
      is_deleted: true,
      deletion_date: new Date(),
      metadata: updateDocumentMetadata(req, faculty.metadata)
    };

    await Registers.findByIdAndUpdate(req.params.id, updateData);
    res.json({ message: 'Faculty deleted successfully' });
  } catch (error) {
    console.error('Delete faculty error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getFacultyByDesignation = async (req, res) => {
  try {
    const { designation } = req.query;
    const designationDoc = await Designation.findOne({
      name: designation,
      is_deleted: false
    });

    if (!designationDoc) {
      return res.status(404).json({ message: 'Designation not found' });
    }

    const faculty = await Registers.find({
      designation_id: designationDoc._id,
      is_deleted: false
    })
      .populate('designation_id', 'name')
      .select('-password');

    res.json(faculty);
  } catch (error) {
    console.error('Get faculty by designation error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createEnrollments = async (studentId, subjects, academicDetails, req) => {
  try {
    console.log('Starting createEnrollments with:', {
      studentId,
      subjects,
      academicDetails
    });

    const enrollments = [];

    const createEnrollmentDocs = async (subjectsList, type) => {
      console.log(`Processing ${type} subjects:`, subjectsList);

      for (const subject of subjectsList) {
        console.log('Creating enrollment for subject:', subject);

        // Check if enrollment already exists
        const existingEnrollment = await SubjectEnrollment.findOne({
          student_id: studentId,
          subject_id: subject.subject_id,
          year_id: academicDetails.year_id,
          is_deleted: false
        });

        if (existingEnrollment) {
          console.log('Found existing enrollment:', existingEnrollment);
          enrollments.push(existingEnrollment);
          continue;
        }

        console.log('No existing enrollment found, creating new one');

        const enrollmentData = {
          student_id: studentId,
          subject_id: subject.subject_id,
          subject_name: subject.subject_name,
          subject_type: type,
          compulsion: type === 'main' ? 'required' : 'optional',
          category: type === 'main' ? 'theory' : 'practical',
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false,
          ...academicDetails
        };

        console.log('New enrollment data:', enrollmentData);

        try {
          const newEnrollment = await SubjectEnrollment.create(enrollmentData);
          console.log('Successfully created new enrollment:', newEnrollment._id);
          enrollments.push(newEnrollment);
        } catch (err) {
          console.error('Error creating enrollment:', err);
          throw err;
        }
      }
    };

    if (subjects.main?.length > 0) {
      console.log('Processing main subjects');
      await createEnrollmentDocs(subjects.main, 'main');
    }

    if (subjects.elective?.length > 0) {
      console.log('Processing elective subjects');
      await createEnrollmentDocs(subjects.elective, 'elective');
    }

    console.log('Successfully completed createEnrollments');
    return enrollments;
  } catch (error) {
    console.error('Error in createEnrollments:', error);
    throw error;
  }
};

export const updateEnrollments = async (studentId, subjects, academicDetails, req) => {
  try {
    console.log('Starting updateEnrollments with:', {
      studentId,
      subjects,
      academicDetails
    });

    // Get existing enrollments for the student
    const existingEnrollments = await SubjectEnrollment.find({
      student_id: studentId,
      year_id: academicDetails.year_id,
      is_deleted: false
    });

    const updateEnrollmentDocs = async (subjectsList, type) => {
      console.log(`Processing ${type} subjects:`, subjectsList);

      for (const subject of subjectsList) {
        console.log('Processing subject:', subject);

        // Check if enrollment already exists
        const existingEnrollment = existingEnrollments.find(e =>
          e.subject_id.toString() === subject.subject_id
        );

        // Skip if enrollment already exists
        if (existingEnrollment) {
          console.log('Enrollment already exists for subject:', subject.subject_name);
          continue;
        }

        // Create new enrollment only if it doesn't exist
        console.log('Creating new enrollment for subject:', subject);
        const enrollmentData = {
          student_id: studentId,
          subject_id: subject.subject_id,
          subject_name: subject.subject_name,
          subject_type: type,
          compulsion: type === 'main' ? 'required' : 'optional',
          category: type === 'main' ? 'theory' : 'practical',
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false,
          ...academicDetails
        };

        console.log('New enrollment data:', enrollmentData);

        try {
          const newEnrollment = await SubjectEnrollment.create(enrollmentData);
          console.log('Successfully created new enrollment:', newEnrollment._id);
        } catch (err) {
          console.error('Error creating enrollment:', err);
          throw err;
        }
      }
    };

    // Process new enrollments
    if (subjects.main?.length > 0) {
      console.log('Processing main subjects');
      await updateEnrollmentDocs(subjects.main, 'main');
    }
    if (subjects.elective?.length > 0) {
      console.log('Processing elective subjects');
      await updateEnrollmentDocs(subjects.elective, 'elective');
    }

    console.log('Successfully completed updateEnrollments');
  } catch (error) {
    console.error('Error in updateEnrollments:', error);
    throw error;
  }
};

export const registerStudent = async (req, res) => {
  try {
    console.log('Starting student registration with password:', req.body.password);

    const { subject_ids } = req.body;
    if (!subject_ids || !Array.isArray(subject_ids)) {
      return res.status(400).json({
        message: 'At least one subject must be selected'
      });
    }

    const studentData = {
      ...req.body,
      smsNumbers: Array.isArray(req.body.smsNumbers) ? req.body.smsNumbers.flat() : [],
      alternateNumbers: Array.isArray(req.body.alternateNumbers) ? req.body.alternateNumbers.flat() : [],
      fatherNumbers: Array.isArray(req.body.fatherNumbers) ? req.body.fatherNumbers.flat() : [],
      motherNumbers: Array.isArray(req.body.motherNumbers) ? req.body.motherNumbers.flat() : []
    };

    const existingStudent = await Registers.findOne({
      $or: [
        { email: studentData.email },
        { rollNumber: studentData.rollNumber },
        { universityRollNumber: studentData.universityRollNumber }
      ],
      is_deleted: false
    });

    if (existingStudent) {
      return res.status(400).json({
        message: 'Student with this email, roll number, or university roll number already exists'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(studentData.password, salt);

    // Create final student object
    const finalStudentData = {
      ...studentData,
      subject_ids: subject_ids.map(id =>
        mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id
      ),
      password: hashedPassword,
      metadata: initializeMetadata(req),
      is_disabled: false,
      is_deleted: false
    };

    delete finalStudentData.username;

    const newStudent = await Registers.create(finalStudentData);

    const academicDetails = {
      branch_id: finalStudentData.branch_id,
      year_id: finalStudentData.year_id,
      division_id: finalStudentData.division_id,
      batch_id: finalStudentData.batch_id
    };

    const subjectDetails = await Subject.find({
      _id: { $in: subject_ids }
    });

    const enrollments = await Promise.all(subject_ids.map(async (subject_id) => {
      const subject = subjectDetails.find(s => s._id.toString() === subject_id.toString());

      const enrollmentData = {
        student_id: newStudent._id,
        subject_id: subject_id,
        subject_name: subject.name,
        subject_type: subject.type,
        compulsion: subject.type === 'main' ? 'required' : 'optional',
        category: subject.type === 'main' ? 'theory' : 'practical',
        ...academicDetails,
        metadata: initializeMetadata(req),
        is_disabled: false,
        is_deleted: false
      };

      const enrollment = new SubjectEnrollment(enrollmentData);
      return enrollment.save();
    }));

    const { password, ...studentResponse } = newStudent.toObject();
    res.status(201).json({
      student: studentResponse,
      enrollments: enrollments
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      message: 'Error registering student',
      error: error.message
    });
  }
};

export const getAllStudents = async (req, res) => {
  try {
    const students = await Registers.find({ is_deleted: false })
      .select('-password')
      .populate('mentor_id', 'name')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('batch_id', 'name')
      .populate('division_id', 'name')
      .populate('designation_id', 'name')
      .populate('subject_ids', 'name');

    console.log('Retrieved students count:', students.length);
    if (students.length > 0) {
      console.log('Sample student subject_ids:', students[0].subject_ids);
    }

    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({
      message: 'Error fetching students',
      error: error.message
    });
  }
};

export const updateStudentRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Registers.findById(id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      ...req.body,
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    const updatedStudent = await Registers.findByIdAndUpdate(
      id,
      updateData,
      { new: true }

    ).select('-password');

    res.json(updatedStudent);
  } catch (error) {
    res.status(500).json({
      message: 'Error updating student registration',
      error: error.message
    });
  }
};

export const deleteStudentRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Registers.findById(id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      is_deleted: true,
      is_disabled: true,
      deletion_date: new Date(),
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    await Registers.findByIdAndUpdate(id, updateData, { new: true });

    await SubjectEnrollment.updateMany(
      { student_id: id },
      {
        is_deleted: true,
        is_disabled: true,
        deletion_date: new Date(),
        metadata: updateDocumentMetadata(req, student.metadata)
      }
    );

    await ExamMarks.updateMany(
      { student_id: id },
      {
        is_deleted: true,
        is_disabled: true,
        deletion_date: new Date(),
        metadata: updateDocumentMetadata(req, student.metadata)
      }
    );

    await ConductedClass.updateMany(
      { 'attendance.student_id': id },
      {
        'attendance.$.is_deleted': true,
        'attendance.$.is_disabled': true,
        'attendance.$.deletion_date': new Date(),
        'attendance.$.metadata': updateDocumentMetadata(req, student.metadata)
      }
    );

    await mongoose.model('Absent').updateMany(
      { student_id: id },
      {
        is_deleted: true,
        is_disabled: true,
        deletion_date: new Date(),
        metadata: updateDocumentMetadata(req, student.metadata)
      }
    );

    res.json({ message: 'Student registration, enrollments, exam marks, and attendance records deleted successfully' });
  } catch (error) {
    console.error('Error in deleteStudentRegistration:', error);
    res.status(500).json({
      message: 'Error deleting student registration',
      error: error.message
    });
  }
};

export const getStudentById = async (req, res) => {
  try {
    const student = await Registers.findById(req.params.id)
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate({
        path: 'mentor_id',
        select: 'name designation_id',
        populate: { path: 'designation_id', select: 'name' }
      })
      .populate('designation_id', 'name')
      .select('-password');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({
      message: 'Error fetching student details',
      error: error.message
    });
  }
};

export const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Registers.findById(id)
      .populate('branch_id')
      .populate('year_id')
      .populate('division_id')
      .populate('batch_id');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Handle smsNumbers - ensure it's an array of strings
    let updateData = {
      ...req.body,
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    if (updateData.smsNumbers) {
      if (!Array.isArray(updateData.smsNumbers)) {
        updateData.smsNumbers = [updateData.smsNumbers.toString()];
      } else {
        updateData.smsNumbers = updateData.smsNumbers.map(num => num.toString());
      }
    }

    if ((!updateData.smsNumbers || updateData.smsNumbers.length === 0) && updateData.mobileNumber) {
      updateData.smsNumbers = [updateData.mobileNumber.toString()];
    }

    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    }

    if (updateData.subject_ids || updateData.subjects) {
      const subject_ids = updateData.subject_ids || [];
      delete updateData.subject_ids;

      const allStudentEnrollments = await SubjectEnrollment.find({
        student_id: id
      });

      const activeEnrollments = allStudentEnrollments.filter(e => !e.is_deleted);
      const deletedEnrollments = allStudentEnrollments.filter(e => e.is_deleted);

      if (subject_ids.length > 0) {
        const subjectDetails = await Subject.find({ _id: { $in: subject_ids } });

        for (const subject_id of subject_ids) {
          const subject = subjectDetails.find(s => s._id.toString() === subject_id.toString());
          if (!subject) continue;

          const existingActiveEnrollment = activeEnrollments.find(e =>
            e.subject_id.toString() === subject_id.toString() &&
            e.year_id.toString() === student.year_id._id.toString()
          );

          if (existingActiveEnrollment) continue;

          const existingDeletedEnrollment = deletedEnrollments.find(e =>
            e.subject_id.toString() === subject_id.toString() &&
            e.year_id.toString() === student.year_id._id.toString()
          );

          if (existingDeletedEnrollment) {
            await SubjectEnrollment.findByIdAndUpdate(
              existingDeletedEnrollment._id,
              {
                is_deleted: false,
                is_disabled: false,
                metadata: updateDocumentMetadata(req, existingDeletedEnrollment.metadata)
              }
            );
            console.log(`Reactivated deleted enrollment for subject_id: ${subject_id}`);
          } else {
            // Create a new enrollment
            const newEnrollment = {
              student_id: id,
              subject_id: subject_id,
              subject_name: subject.name,
              subject_type: subject.type,
              compulsion: subject.type === 'main' ? 'required' : 'optional',
              category: subject.type === 'main' ? 'theory' : 'practical',
              branch_id: student.branch_id._id,
              year_id: student.year_id._id,
              division_id: student.division_id._id,
              batch_id: student.batch_id?._id,
              metadata: initializeMetadata(req),
              is_disabled: false,
              is_deleted: false
            };

            await SubjectEnrollment.create(newEnrollment);
            console.log(`Created new enrollment for subject_id: ${subject_id}`);
          }
        }

        // Mark enrollments as deleted if they're not in the new subject list
        await SubjectEnrollment.updateMany(
          {
            student_id: id,
            subject_id: { $nin: subject_ids },
            is_deleted: false
          },
          {
            is_deleted: true,
            is_disabled: true,
            deletion_date: new Date(),
            metadata: updateDocumentMetadata(req)
          }
        );
      }
    }

    const updatedStudent = await Registers.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate('mentor_id', 'name')
      .select('-password');

    res.json(updatedStudent);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({
      message: 'Error updating student',
      error: error.message
    });
  }
};

export const getStudentByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const student = await Registers.findOne({
      rollNumber,
      is_deleted: false
    })
      .select('name fatherName motherName universityRollNumber');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    console.error('Error fetching student by roll number:', error);
    res.status(500).json({
      message: 'Error fetching student details',
      error: error.message
    });
  }
};

export const handleStudentImport = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results = {
      success: [],
      errors: [],
      validRecords: 0,
      failedRecords: 0
    };

    // Validate file type
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Please upload an Excel file.' });
    }

    // Parse Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    const headers = data.shift();

    const [
      branches,
      years,
      divisions,
      batches,
      designations,
      subjects,
      mentors
    ] = await Promise.all([
      Branch.find({ is_deleted: false }).lean(),
      Year.find({ is_deleted: false }).lean(),
      Division.find({ is_deleted: false }).lean(),
      Batch.find({ is_deleted: false }).lean(),
      Designation.find({ is_deleted: false }).lean(),
      Subject.find({ is_deleted: false }).lean(),
      Registers.find({
        designation_id: { $exists: true },
        is_disabled: false,
        is_deleted: false
      }).populate('designation_id', 'name').lean()
    ]);

    const facultyDesignation = designations.find(d => d.name.toLowerCase() === 'faculty');
    if (!facultyDesignation) {
      return res.status(400).json({ message: 'Faculty designation not found' });
    }

    // Get faculty mentors only
    const facultyMentors = mentors.filter(m =>
      m.designation_id && m.designation_id._id.toString() === facultyDesignation._id.toString()
    );

    const studentDesignation = designations.find(d => d.name.toLowerCase() === 'student');
    if (!studentDesignation) {
      return res.status(400).json({ message: 'Student designation not found' });
    }

    const duplicateTracker = {
      rollNumber: new Map(),
      universityRollNumber: new Map(),
      email: new Map()
    };

    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      const rowNumber = rowIndex + 2; // Add 2 to account for 1-based indexing and header row

      if (!row || row.length === 0 || row.every(cell => !cell)) {
        continue;
      }

      const rowData = headers.reduce((obj, header, index) => {
        if (header === 'dob') {
          const dateValue = row[index];
          if (dateValue) {
            try {
              obj[header] = new Date(dateValue);
              if (isNaN(obj[header].getTime())) {
                throw new Error('Invalid date');
              }
            } catch (error) {
              results.errors.push({
                row: rowNumber,
                error: `Invalid date format for date of birth`
              });
            }
          }
        } else {
          obj[header] = row[index] === undefined ? '' : row[index].toString().trim();
        }
        return obj;
      }, {});

      const requiredFields = [
        'firstName', 'surName', 'email', 'password', 'mobileNumber', 'designation',
        'branch', 'year', 'division', 'mainSubjects', 'gender', 'dob', 'fullName',
        'permanentAddress', 'temporaryAddress', 'nationality',
        'bloodGroup', 'religion', 'category'
      ];

      const missingFields = requiredFields.filter(field => !rowData[field]);
      if (missingFields.length > 0) {
        results.errors.push({
          row: rowNumber,
          error: `Missing required fields: ${missingFields.join(', ')}`
        });
        continue;
      }

      // Validate mobile number format
      if (!/^91[0-9]{10}$/.test(rowData.mobileNumber)) {
        results.errors.push({
          row: rowNumber,
          error: 'Mobile number must start with 91 followed by 10 digits'
        });
        continue;
      }

      // Validate email format
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rowData.email)) {
        results.errors.push({
          row: rowNumber,
          error: 'Invalid email format'
        });
        continue;
      }

      // Process and validate mentor
      if (rowData.mentor) {
        const mentor = facultyMentors.find(m =>
          m.name && rowData.mentor &&
          m.name.toLowerCase() === rowData.mentor.toLowerCase()
        );
        if (!mentor) {
          results.errors.push({
            row: rowNumber,
            error: `Mentor "${rowData.mentor}" not found or is not a faculty member`
          });
          continue;
        }
        rowData.mentor_id = mentor._id;
      }

      // Process and validate subjects
      const mainSubjectNames = rowData.mainSubjects ? rowData.mainSubjects.split(',').map(s => s.trim()).filter(Boolean) : [];
      if (mainSubjectNames.length === 0) {
        results.errors.push({
          row: rowNumber,
          error: 'At least one main subject is required'
        });
        continue;
      }

      const mainSubjects = subjects.filter(s =>
        mainSubjectNames.includes(s.name) && s.type === 'main'
      );

      if (mainSubjects.length !== mainSubjectNames.length) {
        results.errors.push({
          row: rowNumber,
          error: 'One or more main subjects not found'
        });
        continue;
      }

      // Validate branch, year, division
      const branch = branches.find(b => b.name === rowData.branch);
      const year = years.find(y => y.name === rowData.year);
      const division = divisions.find(d => d.name === rowData.division);
      const batch = rowData.batch ? batches.find(b => b.name === rowData.batch) : null;

      if (!branch || !year || !division) {
        results.errors.push({
          row: rowNumber,
          error: `Invalid branch, year, or division`
        });
        continue;
      }

      rowData.branch_id = branch._id;
      rowData.year_id = year._id;
      rowData.division_id = division._id;
      if (batch) rowData.batch_id = batch._id;

      for (const field of ['rollNumber', 'universityRollNumber', 'email']) {
        const value = rowData[field];
        if (value) {
          if (duplicateTracker[field].has(value)) {
            results.errors.push({
              row: rowNumber,
              error: `Duplicate ${field}: ${value}`
            });
          } else {
            duplicateTracker[field].set(value, rowNumber);
          }
        }
      }
    }

    for (const row of data) {
      const rowData = headers.reduce((obj, header, index) => {
        obj[header] = row[index];
        return obj;
      }, {});

      const existingStudent = await Registers.findOne({
        $or: [
          { rollNumber: rowData.rollNumber },
          { universityRollNumber: rowData.universityRollNumber },
          { email: rowData.email }
        ],
        is_deleted: false
      });

      if (existingStudent) {
        results.errors.push({
          row: data.indexOf(row) + 2,
          error: `Student already exists with ${existingStudent.rollNumber || existingStudent.universityRollNumber}`
        });
      }
    }

    if (results.errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed. No records were imported.',
        errors: results.errors
      });
    }

    // Second pass - Process and save valid students
    let processedStudents = [];

    for (const row of data) {
      try {
        if (!row || row.length === 0 || row.every(cell => !cell)) {
          continue;
        }

        const rowData = headers.reduce((obj, header, index) => {
          obj[header] = row[index]?.toString().trim() || '';
          return obj;
        }, {});

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rowData.password || 'password123', salt);

        const mainSubjects = subjects.filter(s =>
          rowData.mainSubjects.split(',').map(n => n.trim()).includes(s.name) &&
          s.type === 'main'
        );

        const electiveSubjects = rowData.electiveSubjects ?
          subjects.filter(s =>
            rowData.electiveSubjects.split(',').map(n => n.trim()).includes(s.name) &&
            s.type === 'elective'
          ) : [];

        // Process branch, year, division
        const branch = branches.find(b => b.name === rowData.branch);
        const year = years.find(y => y.name === rowData.year);
        const division = divisions.find(d => d.name === rowData.division);
        const batch = rowData.batch ? batches.find(b => b.name === rowData.batch) : null;

        if (!branch || !year || !division) {
          throw new Error('Invalid branch, year, or division');
        }

        // Create student data with proper IDs
        const studentData = {
          email: rowData.email,
          alternateEmails: rowData.alternateEmails ? rowData.alternateEmails.split(',').map(e => e.trim()) : [],
          password: hashedPassword,
          designation_id: studentDesignation._id,
          mobileNumber: rowData.mobileNumber,
          subject_ids: [...mainSubjects, ...electiveSubjects].map(s => s._id),
          firstName: rowData.firstName,
          surName: rowData.surName,
          fatherName: rowData.fatherName || '',
          motherName: rowData.motherName || '',
          fullName: rowData.fullName,
          dob: new Date(rowData.dob),
          gender: rowData.gender,
          age: rowData.age || calculateAge(rowData.dob),
          placeOfBirth: rowData.placeOfBirth || '',
          motherTongue: rowData.motherTongue || '',
          bloodGroup: rowData.bloodGroup,
          nationality: rowData.nationality || 'Indian',
          religion: rowData.religion,
          caste: rowData.caste || '',
          category: rowData.category,
          aadharNumber: rowData.aadharNumber || '',
          panNumber: rowData.panNumber || '',
          alternateNumbers: [rowData.alternateNumbers],
          smsNumbers: [rowData.smsNumbers],
          fatherNumbers: [rowData.fatherNumbers],
          motherNumbers: [rowData.motherNumbers],
          fatherOccupation: rowData.fatherOccupation || '',
          motherOccupation: rowData.motherOccupation || '',
          familyAnnualIncome: rowData.familyAnnualIncome || 0,
          permanentAddress: rowData.permanentAddress,
          temporaryAddress: rowData.temporaryAddress,
          mentor_id: rowData.mentor_id || null,
          universityRollNumber: rowData.universityRollNumber,
          universityAdditionalNumber: rowData.universityAdditionalNumber || '',
          rollNumber: rowData.rollNumber,
          batch_id: batch ? batch._id : null,
          branch_id: branch._id,
          division_id: division._id,
          year_id: year._id,
          documentsComplete: rowData.documentsComplete || 'pending',
          remarks: rowData.remarks || '',
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false
        };

        // Add student to be processed
        processedStudents.push({
          studentData,
          subjects: {
            mainSubjects,
            electiveSubjects
          },
          academicDetails: {
            branch_id: branch._id,
            year_id: year._id,
            division_id: division._id,
            batch_id: batch ? batch._id : null
          }
        });

        results.validRecords++;

      } catch (error) {
        results.errors.push({
          row: data.indexOf(row) + 2,
          error: error.message
        });
        results.failedRecords++;
        continue; // Continue processing other records
      }
    }

    const savedStudents = [];
    const savedEnrollments = [];

    for (const record of processedStudents) {
      try {
        // Create student
        const student = await Registers.create(record.studentData);
        savedStudents.push(student);

        // Create enrollments with proper academic details
        const allSubjects = [...record.subjects.mainSubjects, ...record.subjects.electiveSubjects];

        const enrollments = allSubjects.map(subject => ({
          student_id: student._id,
          subject_id: subject._id,
          subject_name: subject.name,
          subject_type: subject.type,
          compulsion: subject.type === 'main' ? 'required' : 'optional',
          category: subject.type === 'main' ? 'theory' : 'practical',
          ...record.academicDetails,
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false
        }));

        const savedEnrollment = await SubjectEnrollment.insertMany(enrollments);
        savedEnrollments.push(...savedEnrollment);

      } catch (error) {
        results.errors.push({
          error: `Error saving student: ${error.message}`
        });
        results.failedRecords++;
        results.validRecords--;
      }
    }

    res.status(200).json({
      message: 'Import process completed',
      summary: {
        total: data.length,
        successful: results.validRecords,
        failed: results.failedRecords,
        enrollments: savedEnrollments.length
      },
      errors: results.errors
    });

  } catch (error) {
    console.error('Error importing students:', error);
    res.status(500).json({
      message: 'Error importing students',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Helper function to calculate age
const calculateAge = (dob) => {
  const today = new Date();
  const birthDate = new Date(dob);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

export const searchStudents = async (req, res) => {
  try {
    const {
      branch_id,
      year_id,
      division_id,
      batch_id,
      fullName,
      rollNumber,
      universityRollNumber,
      student_id,
      select,
      page = 1,
      limit = 10
    } = req.query;

    console.log('Search parameters:', {
      student_id,
      fullName,
      rollNumber,
      universityRollNumber,
      branch_id,
      year_id,
      division_id,
      batch_id,
      select
    });

    const studentDesignation = await Designation.findOne({
      name: "Student",
      is_deleted: false
    });

    if (!studentDesignation) {
      return res.status(404).json({ message: 'Student designation not found' });
    }

    const query = {
      is_deleted: false,
      designation_id: studentDesignation._id
    };

    if (student_id) {
      query._id = student_id;
    } else {
      if (branch_id) query.branch_id = branch_id;
      if (year_id) query.year_id = year_id;
      if (division_id) query.division_id = division_id;
      if (batch_id) query.batch_id = batch_id;

      if (fullName) {
        query.$or = [
          { fullName: new RegExp(fullName, 'i') },
          { firstName: new RegExp(fullName, 'i') },
          { surName: new RegExp(fullName, 'i') }
        ];
      }

      if (rollNumber) {
        query.rollNumber = new RegExp(rollNumber, 'i');
      }

      if (universityRollNumber) {
        query.universityRollNumber = new RegExp(universityRollNumber, 'i');
      }
    }

    console.log('Final query:', JSON.stringify(query, null, 2));

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const students = await Registers
      .find(query)
      // .select(selectFields)
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate({
        path: 'mentor_id',
        select: 'firstName surName fullName name designation_id',
        populate: {
          path: 'designation_id',
          select: 'name'
        }
      })
      .populate('designation_id', 'name')
      .select('-password')
      .populate({
        path: 'mentor_id',
        select: 'firstName surName fullName name designation_id',
        populate: {
          path: 'designation_id',
          select: 'name'
        }
      })
      .populate('designation_id', 'name')
      .select('-password')
      .populate({
        path: 'mentor_id',
        select: 'firstName surName fullName name designation_id',
        populate: {
          path: 'designation_id',
          select: 'name'
        }
      })
      .populate('designation_id', 'name')
      .select('-password')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ firstName: 1, surName: 1 });

    console.log(`Found ${students.length} students matching criteria`);

    const enrichedStudents = await Promise.all(students.map(async (student) => {
      const enrollments = await SubjectEnrollment.find({
        student_id: student._id,
        is_deleted: false
      }).populate('subject_id', 'name type');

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

      const studentObj = student.toObject();
      return {
        ...studentObj,
        subjects: {
          main: mainSubjects,
          elective: electiveSubjects
        }
      };
    }));

    const total = await Registers.countDocuments(query);

    res.json({
      students: enrichedStudents,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });

  } catch (error) {
    console.error('Error searching students:', error);
    res.status(500).json({
      message: 'Error searching students',
      error: error.message
    });
  }
};

export const updateStudentNumbers = async (req, res) => {
  try {
    const { id } = req.params;
    const { rollNumber, universityRollNumber, universityAdditionalNumber, division_id, changedFields } = req.body;

    const student = await Registers.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    let hasChanges = false;

    // Only update fields that are marked as changed in changedFields
    if (changedFields) {
      if (changedFields.rollNumber) {
        // Validate roll number if it's being changed
        if (rollNumber !== student.rollNumber) {
          // Check for roll number uniqueness
          const existingStudent = await Registers.findOne({
            _id: { $ne: id },
            rollNumber,
            is_deleted: false
          });

          if (existingStudent) {
            return res.status(400).json({
              message: `Roll number ${rollNumber} is already assigned to another student`
            });
          }
          updateData.rollNumber = rollNumber;
          hasChanges = true;
        }
      }

      if (changedFields.universityRollNumber && universityRollNumber !== student.universityRollNumber) {
        // Check for university roll number uniqueness
        const existingStudent = await Registers.findOne({
          _id: { $ne: id },
          universityRollNumber,
          is_deleted: false
        });

        if (existingStudent) {
          return res.status(400).json({
            message: `University roll number ${universityRollNumber} is already assigned to another student`
          });
        }
        updateData.universityRollNumber = universityRollNumber;
        hasChanges = true;
      }

      if (changedFields.universityAdditionalNumber && universityAdditionalNumber !== student.universityAdditionalNumber) {
        updateData.universityAdditionalNumber = universityAdditionalNumber;
        hasChanges = true;
      }

      if (changedFields.division_id && division_id !== student.division_id?.toString()) {
        // Check if division exists
        const division = await Division.findById(division_id);
        if (!division) {
          return res.status(400).json({
            message: `Division not found`
          });
        }
        updateData.division_id = division_id;
        hasChanges = true;

        // Also update related subject enrollments
        await SubjectEnrollment.updateMany(
          { student_id: id, is_deleted: false },
          { 
            division_id,
            metadata: updateDocumentMetadata(req)
          }
        );
      }
    }

    if (!hasChanges) {
      return res.json({
        message: 'No changes detected',
        student,
        changedFields: {}
      });
    }

    const updatedStudent = await Registers.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).select('-password')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate({
        path: 'mentor_id',
        select: 'name designation_id',
        populate: { path: 'designation_id', select: 'name' }
      })
      .populate('designation_id', 'name')
      .select('-password');

    return res.json({
      message: 'Student information updated successfully',
      student: updatedStudent,
      changedFields
    });
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({
      message: 'Error updating student',
      error: error.message
    });
  }
};

// Fix the export to make it available for import in routes file
export const searchRegisters = async (req, res) => {
  try {
    const { query, role } = req.query;
    console.log('Search request:', { query, role });

    let filter = { is_deleted: false };

    if (role) {
      const designation = await Designation.findOne({
        name: role.charAt(0).toUpperCase() + role.slice(1),
        is_deleted: false
      });

      if (designation) {
        filter.designation_id = designation._id;
      }
    }

    if (query) {
      filter.$or = [
        { fullName: { $regex: query, $options: 'i' } },
        { rollNumber: { $regex: query, $options: 'i' } }
      ];
    }

    console.log('Final MongoDB filter:', filter);

    const registers = await Registers.find(filter)
      .select('_id fullName')
      .limit(10);

    console.log(`Found ${registers.length} matching records`);
    res.json({ students: registers });
  } catch (error) {
    console.error('Error in searchRegisters:', error);
    res.status(500).json({
      message: 'Error searching registers',
      error: error.message
    });
  }
};

export const getStudentSubjects = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify the student exists
    const student = await Registers.findById(id)
      .populate('subject_ids', 'name type');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // First check existing enrollments
    const enrollments = await SubjectEnrollment.find({
      student_id: id,
      is_deleted: false
    }).populate('subject_id', 'name type');

    // If no enrollments found, create them from the subject_ids if available
    if (enrollments.length === 0 && student.subject_ids && student.subject_ids.length > 0) {
      console.log(`Creating enrollments for student ${id} from subject_ids`);

      // Get academic details
      const academicDetails = {
        branch_id: student.branch_id,
        year_id: student.year_id,
        division_id: student.division_id,
        batch_id: student.batch_id
      };

      // Create the enrollments from subject_ids
      const enrollmentDocs = student.subject_ids.map(subject => ({
        student_id: student._id,
        subject_id: subject._id,
        subject_name: subject.name || 'Unknown Subject',
        subject_type: subject.type || 'main',
        compulsion: subject.type === 'elective' ? 'optional' : 'required',
        category: subject.type === 'elective' ? 'practical' : 'theory',
        ...academicDetails,
        metadata: initializeMetadata(req),
        is_disabled: false,
        is_deleted: false
      }));

      if (enrollmentDocs.length > 0) {
        await SubjectEnrollment.insertMany(enrollmentDocs);
        console.log(`Created ${enrollmentDocs.length} enrollments for student ${id}`);
      }

      // Re-fetch enrollments after creation
      const newEnrollments = await SubjectEnrollment.find({
        student_id: id,
        is_deleted: false
      }).populate('subject_id', 'name type');

      if (newEnrollments.length > 0) {
        enrollments.push(...newEnrollments);
      }
    }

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

    // If no enrollments and no way to create them, fall back to just showing the subject_ids list
    if (enrollments.length === 0 && student.subject_ids && student.subject_ids.length > 0) {
      console.log(`Using subject_ids directly for student ${id}`);
      const subjects = student.subject_ids.map(subject => ({
        subject_id: subject._id,
        subject_name: subject.name || 'Unknown Subject'
      }));

      // Assume all are main subjects if type not available
      return res.json({
        studentId: id,
        studentName: student.fullName,
        subjects: {
          main: subjects,
          elective: []
        },
        fromSubjectIds: true
      });
    }

    return res.json({
      studentId: id,
      studentName: student.fullName,
      subjects: {
        main: mainSubjects,
        elective: electiveSubjects
      },
      fromEnrollments: enrollments.length > 0
    });
  } catch (error) {
    console.error('Error fetching student subjects:', error);
    res.status(500).json({
      message: 'Error fetching student subjects',
      error: error.message
    });
  }
};

export const batchUpdateStudentSubjects = async (req, res) => {
  try {
    const { updates } = req.body;
    
    if (!updates || !Array.isArray(updates)) {
      return res.status(400).json({
        message: 'Invalid request format - updates array required'
      });
    }

    const results = {
      successCount: 0,
      failCount: 0,
      errors: [],
      updatedEnrollments: {}
    };
    
    for (const update of updates) {
      try {
        const { studentId, subjects } = update;

        // Validate student exists
        const student = await Registers.findById(studentId);
        if (!student) {
          results.errors.push({ studentId, error: 'Student not found' });
          results.failCount++;
          continue;
        }

        // Mark existing enrollments as deleted
        await SubjectEnrollment.updateMany(
          { 
            student_id: studentId, 
            is_deleted: false,
            year_id: student.year_id
          },
          { 
            is_deleted: true,
            is_disabled: true,
            metadata: updateDocumentMetadata(req)
          }
        );
        
        const newEnrollments = [];
        
        // Process main subjects
        if (subjects.main?.length > 0) {
          newEnrollments.push(...subjects.main.map(subject => ({
            student_id: studentId,
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
            subject_type: 'main',
            compulsion: 'required',
            category: 'theory',
            year_id: student.year_id,
            division_id: student.division_id,
            branch_id: student.branch_id,
            batch_id: student.batch_id,
            metadata: initializeMetadata(req),
            is_disabled: false,
            is_deleted: false
          })));
        }
        
        // Process elective subjects
        if (subjects.elective?.length > 0) {
          newEnrollments.push(...subjects.elective.map(subject => ({
            student_id: studentId,
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
            subject_type: 'elective',
            compulsion: 'optional',
            category: 'practical',
            year_id: student.year_id,
            division_id: student.division_id,
            branch_id: student.branch_id,
            batch_id: student.batch_id,
            metadata: initializeMetadata(req),
            is_disabled: false,
            is_deleted: false
          })));
        }
        
        if (newEnrollments.length > 0) {
          await SubjectEnrollment.insertMany(newEnrollments);
          
          // Update subject_ids in student record
          await Registers.findByIdAndUpdate(studentId, {
            subject_ids: newEnrollments.map(e => e.subject_id),
            metadata: updateDocumentMetadata(req)
          });
        }
        
        results.updatedEnrollments[studentId] = subjects;
        results.successCount++;
        
      } catch (error) {
        console.error(`Error updating student ${update.studentId}:`, error);
        results.errors.push({ studentId: update.studentId, error: error.message });
        results.failCount++;
      }
    }
    
    res.json(results);
    
  } catch (error) {
    console.error('Batch update error:', error);
    res.status(500).json({
      message: 'Error performing batch update',
      error: error.message
    });
  }
};

export const updatePhoneNumbers = async (req, res) => {
  try {
    const { id } = req.params;
    const { mobileNumber, alternateNumbers, smsNumbers, fatherNumbers, motherNumbers, changedFields } = req.body;

    const student = await Registers.findById(id)
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    let hasChanges = false;

    if (changedFields) {
      if (changedFields.alternateNumbers) {
        updateData.alternateNumbers = alternateNumbers;
        hasChanges = true;
      }

      if (changedFields.smsNumbers) {
        updateData.smsNumbers = smsNumbers;
        hasChanges = true;
      }

      if (changedFields.fatherNumbers) {
        updateData.fatherNumbers = fatherNumbers;
        hasChanges = true;
      }

      if (changedFields.motherNumbers) {
        updateData.motherNumbers = motherNumbers;
        hasChanges = true;
      }
    }

    if (!hasChanges) {
      return res.json({
        message: 'No changes detected',
        student
      });
    }

    const updatedStudent = await Registers.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .select('-password');

    res.json({
      message: 'Phone numbers updated successfully',
      student: updatedStudent
    });
  } catch (error) {
    console.error('Error updating phone numbers:', error);
    res.status(500).json({
      message: 'Error updating phone numbers',
      error: error.message
    });
  }
};

export const handleFacultyImport = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results = {
      success: [],
      errors: [],
      validRecords: 0,
      failedRecords: 0
    };

    // Validate file type
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Please upload an Excel file.' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    const headers = data.shift();

    const facultyDesignation = await Designation.findOne({
      name: { $regex: new RegExp('^faculty$', 'i') },
      is_deleted: false
    });

    const adminDesignation = await Designation.findOne({
      name: { $regex: new RegExp('^admin$', 'i') },
      is_deleted: false
    });

    if (!facultyDesignation || !adminDesignation) {
      return res.status(400).json({ message: 'Required designations not found' });
    }

    const duplicateTracker = {
      email: new Map(),
      mobileNumber: new Map()
    };

    // Validate all records first
    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      const rowNumber = rowIndex + 2;

      if (!row || row.length === 0 || row.every(cell => !cell)) {
        continue;
      }

      const rowData = headers.reduce((obj, header, index) => {
        obj[header] = row[index]?.toString().trim() || '';
        return obj;
      }, {});

      // Validate required fields
      const requiredFields = ['firstName', 'surName', 'email', 'password', 'mobileNumber', 'designation'];
      const missingFields = requiredFields.filter(field => !rowData[field]);
      
      if (missingFields.length > 0) {
        results.errors.push({
          row: rowNumber,
          error: `Missing required fields: ${missingFields.join(', ')}`
        });
        continue;
      }

      // Validate email format
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rowData.email)) {
        results.errors.push({
          row: rowNumber,
          error: 'Invalid email format'
        });
        continue;
      }

      // Validate mobile number
      if (!/^91[0-9]{10}$/.test(rowData.mobileNumber)) {
        results.errors.push({
          row: rowNumber,
          error: 'Mobile number must start with 91 followed by 10 digits'
        });
        continue;
      }

      // Check for duplicates within the file
      for (const field of ['email', 'mobileNumber']) {
        const value = rowData[field];
        if (duplicateTracker[field].has(value)) {
          results.errors.push({
            row: rowNumber,
            error: `Duplicate ${field}: ${value}`
          });
        } else {
          duplicateTracker[field].set(value, rowNumber);
        }
      }

      // Check for existing faculty in database
      const existingFaculty = await Registers.findOne({
        $or: [
          { email: rowData.email },
          { mobileNumber: rowData.mobileNumber }
        ],
        is_deleted: false
      });

      if (existingFaculty) {
        results.errors.push({
          row: rowNumber,
          error: `Faculty already exists with this email or mobile number`
        });
        continue;
      }
    }

    if (results.errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed. No records were imported.',
        errors: results.errors
      });
    }

    // Import validated records
    for (const row of data) {
      try {
        if (!row || row.length === 0 || row.every(cell => !cell)) {
          continue;
        }

        const rowData = headers.reduce((obj, header, index) => {
          obj[header] = row[index]?.toString().trim() || '';
          return obj;
        }, {});

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rowData.password, salt);

        const designation = rowData.designation.toLowerCase() === 'admin' 
          ? adminDesignation 
          : facultyDesignation;

        const facultyData = {
          firstName: rowData.firstName,
          surName: rowData.surName,
          fullName: rowData.fullName || `${rowData.firstName} ${rowData.surName}`,
          email: rowData.email,
          password: hashedPassword,
          designation_id: designation._id,
          mobileNumber: rowData.mobileNumber,
          dob: rowData.dob ? new Date(rowData.dob) : undefined,
          gender: rowData.gender,
          age: rowData.age,
          motherTongue: rowData.motherTongue,
          bloodGroup: rowData.bloodGroup,
          nationality: rowData.nationality || 'Indian',
          religion: rowData.religion,
          caste: rowData.caste,
          category: rowData.category,
          aadharNumber: rowData.aadharNumber,
          panNumber: rowData.panNumber,
          alternateNumbers: rowData.alternateNumbers ? rowData.alternateNumbers.split(',').map(n => n.trim()) : [],
          alternateEmails: rowData.alternateEmails ? rowData.alternateEmails.split(',').map(e => e.trim()) : [],
          smsNumbers: rowData.smsNumbers ? rowData.smsNumbers.split(',').map(n => n.trim()) : [],
          permanentAddress: rowData.permanentAddress,
          temporaryAddress: rowData.temporaryAddress,
          department: rowData.department,
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false
        };

        const newFaculty = await Registers.create(facultyData);
        results.validRecords++;
        results.success.push(newFaculty._id);

      } catch (error) {
        console.error('Error creating faculty:', error);
        results.errors.push({
          row: data.indexOf(row) + 2,
          error: error.message
        });
        results.failedRecords++;
      }
    }

    res.status(200).json({
      message: 'Import process completed',
      summary: {
        total: data.length,
        successful: results.validRecords,
        failed: results.failedRecords
      },
      errors: results.errors,
      success: results.success
    });

  } catch (error) {
    console.error('Error importing faculty:', error);
    res.status(500).json({
      message: 'Error importing faculty',
      error: error.message
    });
  }
};