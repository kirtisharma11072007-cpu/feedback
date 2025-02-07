import mongoose from "mongoose";
import bcrypt from 'bcryptjs'; // Change this line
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
import { updateDocumentMetadata, initializeMetadata } from "./metadata.controller.js";
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';

export const createRegister = async (req, res) => {
  try {
    const { name, rollNo, universityRollNo, batch_id, branch_id, division_id, year_id, subjects } = req.body;

    // Find student designation
    const studentDesignation = await Designation.findOne({ name: 'Student' });
    if (!studentDesignation) {
      return res.status(400).json({ message: 'Student designation not found' });
    }

    const registerData = {
      name,
      rollNo,
      universityRollNo,
      subjects,
      batch_id,
      branch_id,
      division_id,
      year_id,
      designation_id: studentDesignation._id,
      role: 'student',
      metadata: {
        created: {
          date: new Date(),
          ip: req.ip,
          browser_name: req.headers['user-agent']
        }
      },
      is_disabled: false,
      is_deleted: false
    };

    const register = new Register(registerData);
    await register.save();

    res.status(201).json(register);
  } catch (error) {
    console.error('Error in createRegister:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createTeacher = async (req, res) => {
  try {
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const metadata = {
      created: createMetadataObject(user_id, ip, browser_name)
    };

    const {
      name,
      email,
      password,
      dateOfBirth,
      mobileNumber,
      department,
      comment,
      subject_ids
    } = req.body;

    // Validate required fields
    if (!name || !email || !password || !department) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Ensure subject_ids is an array and not empty
    if (!Array.isArray(subject_ids) || subject_ids.length === 0) {
      return res.status(400).json({ message: 'At least one subject must be selected' });
    }

    const facultyDesignation = await Designation.findOne({
      name: "Faculty",
      is_deleted: false,
      is_disabled: false
    });

    if (!facultyDesignation) {
      return res.status(404).json({ message: 'Faculty designation not found' });
    }

    const newTeacher = new Register({
      name,
      email,
      password,
      designation_id: facultyDesignation._id,
      dateOfBirth,
      mobileNumber,
      department,
      comment,
      subject_ids: subject_ids.map(id => new mongoose.Types.ObjectId(id)),
      metadata,
      is_disabled: false,
      is_deleted: false
    });

    await newTeacher.save();

    const populatedTeacher = await Register.findById(newTeacher._id)
      .populate('subject_ids', 'name subjects_abbr')
      .populate('designation_id', 'name')
      .select('-password');

    return res.status(201).json(populatedTeacher);

  } catch (err) {
    console.error('Error in createTeacher:', err);
    return res.status(500).json({
      message: 'Error creating teacher',
      error: err.message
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

export const getTeachers = async (req, res) => {
  try {
    const facultyDesignation = await Designation.findOne({
      name: "Faculty",
      is_deleted: false
    });

    if (!facultyDesignation) {
      return res.status(404).json({
        message: 'Faculty designation not found'
      });
    }

    const teachers = await Register.find({
      designation_id: facultyDesignation._id,
      is_deleted: false,
      is_disabled: false
    })
      .populate('designation_id', 'name')
      .populate('subject_ids', 'name')
      .select('name designation_id email department subject_ids');

    if (!teachers) {
      return res.json([]);
    }

    res.json(teachers);
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({
      message: 'Error fetching teachers',
      error: error.message
    });
  }
};

export const getRegisterById = async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('subject_ids', 'name subjects_abbr')
      .populate('designation_id', 'name');
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }
    res.status(200).json(teacher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateRegister = async (req, res) => {
  try {
    const teacher = await Registers.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }

    const {
      name,
      email,
      dateOfBirth,
      mobileNumber,
      department,
      subject_ids,
      password,
      comment
    } = req.body;

    if (!name?.trim() || !email?.trim() || !dateOfBirth || !mobileNumber?.trim() || !department?.trim()) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const updateData = {
      name,
      email,
      teacherProfile: {
        dateOfBirth,
        mobileNumber,
        department,
        comment,
        subject_ids: subject_ids?.map(id => new mongoose.Types.ObjectId(id))
      },
      metadata: updateDocumentMetadata(req, teacher.metadata)
    };

    if (password?.trim()) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const updatedTeacher = await Registers.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    )
      .populate('teacherProfile.subject_ids', 'name subjects_abbr')
      .populate('designation_id', 'name');

    res.status(200).json(updatedTeacher);
  } catch (error) {
    res.status(500).json({ message: "Error updating teacher", error: error.message });
  }
};

export const deleteRegister = async (req, res) => {
  try {
    const teacher = await Register.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }

    const updateData = {
      is_deleted: true,
      deletion_date: new Date(),
      ...updateDocumentMetadata(req, teacher.metadata)
    };

    await Register.findByIdAndUpdate(req.params.id, updateData);
    res.status(200).json({ message: "Teacher deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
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

export const getByDesignation = async (req, res) => {
  try {
    const { designation } = req.query;
    const designationDoc = await Designation.findOne({ name: designation });

    if (!designationDoc) {
      return res.status(404).json({ message: 'Designation not found' });
    }

    const users = await Register.find({
      designation_id: designationDoc._id,
      is_deleted: false
    }).populate([
      'designation_id',
      'branch_id',
      'year_id',
      'division_id',
      'batch_id',
      'subject_ids'
    ]);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await Registers.findOne({ email })
      .populate('designation_id', 'name')
      .select('+password');

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const role = user.designation_id.name.toLowerCase() === 'faculty' 
    ? 'faculty' 
    : user.designation_id.name.toLowerCase() === 'student' 
      ? 'student' 
      : 'admin';
      const token = jwt.sign(
      {
        adminId: user._id,
        designation_id: user.designation_id,
        role: role
      },
      process.env.JWT_SECRET,
      { expiresIn: "6h" }
    );

    res.json({
      token,
      role,
      email: user.email,
      designation: user.designation_id.name,
      userId: user._id,
      message: "Login successful"
    });
  } catch (error) {
    console.error("Error during login:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.admin.adminId;
    const userRole = req.admin.role;

    console.log(`Password change attempt for user ${userId} with role ${userRole}`);

    // Find user by ID and include password field
    const user = await Registers.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify old password
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Validate new password
    if (!newPassword || newPassword.length < 6 || newPassword.length > 12) {
      return res.status(400).json({ 
        message: 'New password must be between 6 and 12 characters' 
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    user.password = hashedPassword;
    user.metadata = updateDocumentMetadata(req, user.metadata);
    await user.save();

    console.log(`Password successfully changed for user ${userId}`);

    res.json({ 
      message: 'Password changed successfully',
      userRole: userRole
    });

  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ 
      message: 'Error changing password',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const createEnrollments = async (studentId, subjects, academicDetails, req) => {
  try {
    const enrollments = [];

    const createEnrollmentDocs = async (subjectsList, type) => {
      for (const subject of subjectsList) {
        await SubjectEnrollment.updateMany(
          {
            student_id: studentId,
            subject_id: subject.subject_id,
            is_deleted: false
          },
          {
            is_deleted: true,
            deletion_date: new Date(),
            metadata: updateDocumentMetadata(req)
          }
        );

        // Then create new enrollment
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

        const enrollment = new SubjectEnrollment(enrollmentData);
        enrollments.push(await enrollment.save());
      }
    };

    if (subjects.main?.length > 0) {
      await createEnrollmentDocs(subjects.main, 'main');
    }

    if (subjects.elective?.length > 0) {
      await createEnrollmentDocs(subjects.elective, 'elective');
    }

    return enrollments;
  } catch (error) {
    console.error('Error creating enrollments:', error);
    throw error;
  }
};

export const updateEnrollments = async (studentId, subjects, academicDetails, req) => {
  try {
    // First, mark all existing enrollments as inactive
    await SubjectEnrollment.updateMany(
      { student_id: studentId },
      {
        is_deleted: true,
        is_disabled: true,
        deletion_date: new Date(),
        metadata: updateDocumentMetadata(req)
      }
    );

    // Then create or reactivate enrollments for current subjects
    const updateEnrollmentDocs = async (subjectsList, type) => {
      for (const subject of subjectsList) {
        // Find any existing enrollment
        const existing = await SubjectEnrollment.findOne({
          student_id: studentId,
          subject_id: subject.subject_id
        });

        if (existing) {
          // If enrollment exists, reactivate it
          await SubjectEnrollment.findByIdAndUpdate(existing._id, {
            ...academicDetails,
            subject_name: subject.subject_name,
            is_deleted: false,
            is_disabled: false,
            deletion_date: null,
            metadata: updateDocumentMetadata(req, existing.metadata)
          });
        } else {
          // Create new enrollment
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
          await SubjectEnrollment.create(enrollmentData);
        }
      }
    };

    // Process main and elective subjects
    if (subjects.main?.length > 0) {
      await updateEnrollmentDocs(subjects.main, 'main');
    }
    if (subjects.elective?.length > 0) {
      await updateEnrollmentDocs(subjects.elective, 'elective');
    }

  } catch (error) {
    console.error('Error updating enrollments:', error);
    throw error;
  }
};

export const registerStudent = async (req, res) => {
  try {
    console.log('Starting student registration with password:', req.body.password);

    const { subject_ids } = req.body;
    if (!subject_ids || !Array.isArray(subject_ids) || subject_ids.length === 0) {
      return res.status(400).json({
        message: 'At least one subject must be selected'
      });
    }

    // Update to check only email, not username
    const existingStudent = await Registers.findOne({
      $or: [
        { email: req.body.email },
        { rollNumber: req.body.rollNumber },
        { universityRollNumber: req.body.universityRollNumber }
      ],
      is_deleted: false
    });

    if (existingStudent) {
      return res.status(400).json({
        message: 'Student with this email, roll number, or university roll number already exists'
      });
    }

    // Hash password ONCE here
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);
    console.log('Generated hashed password with bcryptjs:', {
      password: hashedPassword,
      prefix: hashedPassword.substring(0, 4)
    });

    const studentData = {
      ...req.body,
      subject_ids: subject_ids.map(id => 
        mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id
      ),
      password: hashedPassword, // Use the hashed password
      metadata: initializeMetadata(req),
      is_disabled: false,
      is_deleted: false
    };

    // Remove username field if it exists
    delete studentData.username;

    // Create new student WITHOUT triggering the pre-save password hash
    const newStudent = await Registers.create(studentData);

    // Create subject enrollments for the student
    const academicDetails = {
      branch_id: studentData.branch_id,
      year_id: studentData.year_id,
      division_id: studentData.division_id,
      batch_id: studentData.batch_id
    };

    // Fetch subject details to determine type (main/elective)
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

    // Return response without password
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
      .populate('subject_ids', 'name'); // Add this line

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

    // Update student record
    await Registers.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );
    await Registers.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    await SubjectEnrollment.updateMany(
      { student_id: id },
      {
        is_deleted: true,
        is_disabled: true,
        deletion_date: new Date(),
        metadata: updateDocumentMetadata(req, student.metadata)
      }
    );

    res.json({ message: 'Student registration and enrollments deleted successfully' });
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
    console.log('Updating student with ID:', id);
    console.log('Update data:', req.body);

    const student = await Registers.findById(id);
    if (!student) {
      console.log('Student not found with ID:', id);
      return res.status(404).json({ message: 'Student not found' });
    }

    // Create academic details object
    const academicDetails = {
      branch_id: req.body.branch_id || student.branch_id,
      year_id: req.body.year_id || student.year_id,
      division_id: req.body.division_id || student.division_id,
      batch_id: req.body.batch_id || student.batch_id
    };

    // Handle subject enrollments if present
    if (req.body.subjects) {
      console.log('Processing subject enrollments:', req.body.subjects);
      
      // First, mark all existing enrollments as deleted
      await SubjectEnrollment.updateMany(
        { 
          student_id: id,
          is_deleted: false
        },
        {
          is_deleted: true,
          deletion_date: new Date(),
          metadata: updateDocumentMetadata(req)
        }
      );

      // Create new enrollments for main subjects
      if (req.body.subjects.main?.length > 0) {
        for (const subject of req.body.subjects.main) {
          await SubjectEnrollment.create({
            student_id: id,
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
            subject_type: 'main',
            compulsion: 'required',
            category: 'theory',
            ...academicDetails,
            metadata: initializeMetadata(req),
            is_disabled: false,
            is_deleted: false
          });
        }
      }

      // Create new enrollments for elective subjects
      if (req.body.subjects.elective?.length > 0) {
        for (const subject of req.body.subjects.elective) {
          await SubjectEnrollment.create({
            student_id: id,
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
            subject_type: 'elective',
            compulsion: 'optional',
            category: 'practical',
            ...academicDetails,
            metadata: initializeMetadata(req),
            is_disabled: false,
            is_deleted: false
          });
        }
      }
    }

    // Update the student record
    const updateData = {
      ...req.body,
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    // Handle password update if provided
    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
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

    // Fetch updated enrollments
    const updatedEnrollments = await SubjectEnrollment.find({
      student_id: id,
      is_deleted: false
    });

    // Format the response
    const formattedResponse = {
      ...updatedStudent.toObject(),
      subjects: {
        main: updatedEnrollments
          .filter(e => e.subject_type === 'main')
          .map(e => ({
            subject_id: e.subject_id,
            subject_name: e.subject_name
          })),
        elective: updatedEnrollments
          .filter(e => e.subject_type === 'elective')
          .map(e => ({
            subject_id: e.subject_id,
            subject_name: e.subject_name
          }))
      }
    };

    res.json(formattedResponse);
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
      errors: []
    };

    const allowedTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Please upload an Excel file.' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    const headers = data.shift();

    // Track duplicates with their locations
    const duplicateTracker = {
      rollNumber: new Map(),
      universityRollNumber: new Map(),
      email: new Map(),
      username: new Map()
    };

    const duplicates = [];

    // First pass - check for duplicates in the Excel file and database
    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      const rowData = headers.reduce((obj, header, index) => {
        obj[header] = row[index] === undefined ? '' : row[index].toString().trim();
        return obj;
      }, {});

      const rowNumber = rowIndex + 2;

      // Skip empty rows
      if (Object.values(rowData).every(val => !val)) {
        continue;
      }

      // Check required fields first
      const requiredFields = ['rollNumber', 'universityRollNumber', 'batch', 'branch', 'year', 'division'];
      const missingFields = requiredFields.filter(field => !rowData[field]);
      if (missingFields.length > 0) {
        results.errors.push({
          row: rowNumber,
          error: `Missing required fields: ${missingFields.join(', ')}`
        });
        continue;
      }

      ['rollNumber', 'universityRollNumber', 'email', 'username'].forEach(field => {
        if (rowData[field] && rowData[field].trim()) {
          if (duplicateTracker[field].has(rowData[field])) {
            duplicateTracker[field].get(rowData[field]).push(rowNumber);
          } else {
            duplicateTracker[field].set(rowData[field], [rowNumber]);
          }
        }
      });

      try {
        // Validate batch existence
        const batch = await Batch.findOne({
          name: { $regex: new RegExp(`^${rowData.batch}$`, 'i') },
          is_deleted: false
        });

        if (!batch) {
          results.errors.push({
            row: rowNumber,
            error: `Batch not found: ${rowData.batch}`
          });
          continue;
        }

        // Check for existing student in database
        const existingStudent = await Registers.findOne({
          $or: [
            { rollNumber: rowData.rollNumber },
            { universityRollNumber: rowData.universityRollNumber },
            { email: rowData.email },
            { username: rowData.username }
          ],
          is_deleted: { $ne: true }
        });

        if (existingStudent) {
          duplicates.push({
            rows: [rowNumber],
            field: 'database',
            value: rowData.rollNumber || rowData.universityRollNumber,
            message: `Student already exists with ${existingStudent.rollNumber || existingStudent.universityRollNumber}`
          });
        }
      } catch (error) {
        results.errors.push({
          row: rowNumber,
          error: `Error validating row: ${error.message}`
        });
      }
    }

    // Check for duplicates within the file
    for (const [field, tracker] of Object.entries(duplicateTracker)) {
      for (const [value, rows] of tracker) {
        if (rows.length > 1) {
          duplicates.push({
            rows: rows,
            field: field,
            value: value,
            message: `Duplicate ${field} found in rows: ${rows.join(', ')}`
          });
        }
      }
    }

    if (duplicates.length > 0) {
      return res.status(400).json({
        message: 'Duplicate entries found. The entire file has been rejected.',
        duplicates: duplicates,
        summary: {
          totalDuplicates: duplicates.length,
          affectedRows: [...new Set(duplicates.flatMap(d => d.rows))].sort((a, b) => a - b)
        }
      });
    }

    if (results.errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed. No records were imported.',
        errors: results.errors
      });
    }

    const studentsToInsert = [];

    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      try {
        const row = data[rowIndex];
        const rowData = headers.reduce((obj, header, index) => {
          obj[header] = row[index] === undefined ? '' : row[index].toString().trim();
          return obj;
        }, {});

        const branch = await Branch.findOne({ name: { $regex: new RegExp(`^${rowData.branch}$`, 'i') } });
        const year = await Year.findOne({ name: { $regex: new RegExp(`^${rowData.year}$`, 'i') } });
        const division = await Division.findOne({ name: { $regex: new RegExp(`^${rowData.division}$`, 'i') } });
        const batch = await Batch.findOne({ name: { $regex: new RegExp(`^${rowData.batch}$`, 'i') } });
        const designation = await Designation.findOne({ name: { $regex: new RegExp(`^${rowData.designation}$`, 'i') } });
        const mentor = rowData.mentor ? await Registers.findOne({ name: { $regex: new RegExp(`^${rowData.mentor}$`, 'i') } }) : null;

        const mainSubjects = await Promise.all((rowData.mainSubjects || '').split(',')
          .map(name => name.trim())
          .filter(Boolean)
          .map(async name => {
            const subject = await Subject.findOne({
              name: { $regex: new RegExp(`^${name}$`, 'i') },
              type: 'main'
            });
            if (!subject) throw new Error(`Main subject not found: ${name}`);
            return { subject_id: subject._id, subject_name: subject.name };
          }));

        const electiveSubjects = await Promise.all((rowData.electiveSubjects || '').split(',')
          .map(name => name.trim())
          .filter(Boolean)
          .map(async name => {
            const subject = await Subject.findOne({
              name: { $regex: new RegExp(`^${name}$`, 'i') },
              type: 'elective'
            });
            if (!subject) throw new Error(`Elective subject not found: ${name}`);
            return { subject_id: subject._id, subject_name: subject.name };
          }));

        if (!batch) throw new Error(`Batch not found: ${rowData.batch}`);
        if (!branch) throw new Error(`Branch not found: ${rowData.branch}`);
        if (!year) throw new Error(`Year not found: ${rowData.year}`);
        if (!division) throw new Error(`Division not found: ${rowData.division}`);
        if (!batch) throw new Error(`Batch not found: ${rowData.batch}`);
        if (!designation) throw new Error(`Designation not found: ${rowData.designation}`);
        if (rowData.mentor && !mentor) throw new Error(`Mentor not found: ${rowData.mentor}`);

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rowData.password || 'password123', salt);

        // Convert string arrays
        const arrayFields = ['alternateNumbers', 'fatherNumbers', 'motherNumbers'];
        arrayFields.forEach(field => {
          if (rowData[field]) {
            rowData[field] = rowData[field].split(',').map(item => item.trim()).filter(Boolean);
          } else {
            rowData[field] = [];
          }
        });

        // Convert DOB to proper date format if provided
        if (rowData.dob) {
          rowData.dob = new Date(rowData.dob);
        }

        // Convert numeric fields
        if (rowData.age) rowData.age = parseInt(rowData.age) || null;
        if (rowData.familyAnnualIncome) rowData.familyAnnualIncome = parseFloat(rowData.familyAnnualIncome) || null;

        const studentData = {
          firstName: rowData.firstName,
          surName: rowData.surName,
          fatherName: rowData.fatherName,
          motherName: rowData.motherName,
          fullName: rowData.fullName,
          dob: rowData.dob,
          gender: rowData.gender,
          age: rowData.age,
          placeOfBirth: rowData.placeOfBirth,
          motherTongue: rowData.motherTongue,
          bloodGroup: rowData.bloodGroup,
          nationality: rowData.nationality,
          religion: rowData.religion,
          caste: rowData.caste,
          category: rowData.category,
          aadharNumber: rowData.aadharNumber,
          panNumber: rowData.panNumber,
          mobileNumber: rowData.mobileNumber,
          alternateNumbers: rowData.alternateNumbers,
          fatherNumbers: rowData.fatherNumbers,
          motherNumbers: rowData.motherNumbers,
          email: rowData.email,
          fatherOccupation: rowData.fatherOccupation,
          motherOccupation: rowData.motherOccupation,
          familyAnnualIncome: rowData.familyAnnualIncome,
          permanentAddress: rowData.permanentAddress,
          temporaryAddress: rowData.temporaryAddress,
          mentor_id: mentor?._id,
          universityRollNumber: rowData.universityRollNumber,
          universityAdditionalNumber: rowData.universityAdditionalNumber,
          rollNumber: rowData.rollNumber,
          branch_id: branch._id,
          year_id: year._id,
          batch_id: batch._id,
          division_id: division._id,
          designation_id: designation._id,
          username: rowData.username,
          password: hashedPassword,
          smsNumber: [rowData.mobileNumber], // Set SMS number from mobile number
          subjects: {
            main: mainSubjects,
            elective: electiveSubjects
          },
          documentsComplete: rowData.documentsComplete || 'pending',
          remarks: rowData.remarks,
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false
        };

        // Validate the complete student data
        const student = new Registers(studentData);
        await student.validate();

        studentsToInsert.push(studentData);

      } catch (error) {
        results.errors.push({
          row: rowIndex + 2,
          error: error.message
        });
      }
    }

    if (results.errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed. No records were imported.',
        errors: results.errors
      });
    }

    await Registers.insertMany(studentsToInsert, { ordered: false });

    res.json({
      message: 'Import completed successfully',
      summary: {
        total: data.length,
        successful: studentsToInsert.length,
        failed: results.errors.length
      }
    });

  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      message: 'Error importing students',
      error: error.message
    });
  }
};

export const searchStudents = async (req, res) => {
  try {
    const {
      fullName,
      rollNumber,
      universityRollNumber,
      branch_id,
      year_id,
      division_id,
      batch_id,
      page = 1,
      limit = 10
    } = req.query;

    const query = { is_deleted: { $ne: true } };

    if (fullName) {
      query.$or = [
        { fullName: { $regex: new RegExp(fullName, 'i') } },
        { firstName: { $regex: new RegExp(fullName, 'i') } },
        { surName: { $regex: new RegExp(fullName, 'i') } }
      ];
    }
    if (rollNumber) query.rollNumber = { $regex: new RegExp(rollNumber, 'i') };
    if (universityRollNumber) query.universityRollNumber = { $regex: new RegExp(universityRollNumber, 'i') };
    if (branch_id) query.branch_id = branch_id;
    if (year_id) query.year_id = year_id;
    if (division_id) query.division_id = division_id;
    if (batch_id) query.batch_id = batch_id;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // First, get the base student data
    const students = await Registers
      .find(query)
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
      .select('-password')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ firstName: 1, surName: 1 });

    // Then, for each student, get their subject enrollments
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