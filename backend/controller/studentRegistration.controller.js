import StudentRegistration from '../models/StudentRegistration.model.js';
import bcrypt from 'bcryptjs';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const registerStudent = async (req, res) => {
  try {
    // Check for existing student with same username or roll numbers
    const existingStudent = await StudentRegistration.findOne({
      $or: [
        { username: req.body.username },
        { rollNumber: req.body.rollNumber },
        { universityRollNumber: req.body.universityRollNumber },
        { email: req.body.email }
      ]
    });

    if (existingStudent) {
      return res.status(400).json({
        message: 'Student with this username, roll number, or email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    // Create new student with properly structured metadata
    const studentData = {
      ...req.body,
      password: hashedPassword,
      metadata: initializeMetadata(req),  // This ensures proper metadata structure
      is_disabled: false,
      is_deleted: false
    };

    const newStudent = new StudentRegistration(studentData);
    await newStudent.save();

    // Return success response without password
    const { password, ...studentResponse } = newStudent.toObject();
    res.status(201).json(studentResponse);

  } catch (error) {
    console.error('Error in student registration:', error);
    res.status(500).json({
      message: 'Error registering student',
      error: error.message
    });
  }
};

export const checkUsernameAvailability = async (req, res) => {
  try {
    const { username } = req.params;
    const existingStudent = await StudentRegistration.findOne({ username });
    res.json({
      isAvailable: !existingStudent,
      message: existingStudent ? 'Username is already taken' : 'Username is available'
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error checking username availability',
      error: error.message
    });
  }
};

export const checkUsername = async (req, res) => {
  try {
    const { username } = req.params;
    
    if (!username) {
      return res.status(400).json({
        isAvailable: false,
        message: 'Username is required'
      });
    }

    const existingStudent = await StudentRegistration.findOne({ 
      username,
      is_deleted: false 
    });

    res.json({
      isAvailable: !existingStudent,
      message: existingStudent ? 'Username is already taken' : 'Username is available'
    });
  } catch (error) {
    console.error('Error checking username:', error);
    res.status(500).json({
      message: 'Error checking username availability',
      error: error.message
    });
  }
};

export const getStudentByRollNumber = async (req, res) => {
  try {
    const student = await StudentRegistration.findOne({ rollNumber: req.params.rollNumber })
      .select('-password')
      .populate('mentor_id', 'name')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('batch_id', 'name')
      .populate('division_id', 'name')
      .populate('designation_id', 'name');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching student details',
      error: error.message
    });
  }
};

export const updateStudentRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await StudentRegistration.findById(id);
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      ...req.body,
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    const updatedStudent = await StudentRegistration.findByIdAndUpdate(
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
    const student = await StudentRegistration.findById(id);
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const updateData = {
      is_deleted: true,
      deletion_date: new Date(),
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    const deletedStudent = await StudentRegistration.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    res.json({ message: 'Student registration deleted successfully' });
  } catch (error) {
    res.status(500).json({
      message: 'Error deleting student registration',
      error: error.message
    });
  }
};
  