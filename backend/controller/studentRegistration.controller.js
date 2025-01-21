import StudentRegistration from '../models/StudentRegistration.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import bcrypt from 'bcryptjs';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

// Add this new function for creating enrollments
const createEnrollments = async (studentId, subjects, academicDetails, req) => {
  try {
    const enrollments = [];

    // Helper function to create enrollment documents
    const createEnrollmentDocs = async (subjectsList, type) => {
      for (const subject of subjectsList) {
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

    if (subjects.main && subjects.main.length > 0) {
      await createEnrollmentDocs(subjects.main, 'main');
    }

    if (subjects.elective && subjects.elective.length > 0) {
      await createEnrollmentDocs(subjects.elective, 'elective');
    }

    return enrollments;
  } catch (error) {
    console.error('Error creating enrollments:', error);
    throw error;
  }
};

export const registerStudent = async (req, res) => {
  try {
    const requiredFields = [
      'firstName', 'surName', 'email', 'mobileNumber', 
      'rollNumber', 'universityRollNumber', 'branch_id',
      'year_id', 'batch_id', 'division_id', 'username',
      'password', 'designation_id'
    ];

    const missingFields = requiredFields.filter(field => !req.body[field]);
    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    const existingStudent = await StudentRegistration.findOne({
      $or: [
        { username: req.body.username },
        { rollNumber: req.body.rollNumber },
        { universityRollNumber: req.body.universityRollNumber },
        { email: req.body.email }
      ],
      is_deleted: false
    });

    if (existingStudent) {
      return res.status(400).json({
        message: 'Student with this username, roll number, or email already exists'
      });
    }

    // Hash password and prepare student data
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    const studentData = {
      ...req.body,
      password: hashedPassword,
      metadata: initializeMetadata(req),
      is_disabled: false,
      is_deleted: false
    };

    const newStudent = new StudentRegistration(studentData);
    await newStudent.save();

    const academicDetails = {
      branch_id: req.body.branch_id,
      year_id: req.body.year_id,
      division_id: req.body.division_id,
      batch_id: req.body.batch_id
    };

    const enrollments = await createEnrollments(
      newStudent._id, 
      req.body.subjects,
      academicDetails,
      req  // Pass the req object to createEnrollments
    );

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

export const getAllStudents = async (req, res) => {
  try {
    const students = await StudentRegistration.find({ is_deleted: false })
      .select('-password')
      .populate('mentor_id', 'name')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('batch_id', 'name')
      .populate('division_id', 'name')
      .populate('designation_id', 'name');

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
      is_disabled: true,
      deletion_date: new Date(),
      metadata: updateDocumentMetadata(req, student.metadata)
    };

    // Update student record
    await StudentRegistration.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );
    await StudentRegistration.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    // Update associated subject enrollments
    await SubjectEnrollment.updateMany(
      { student_id: id },      {         is_deleted: true,        is_disabled: true,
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
    const student = await StudentRegistration.findById(req.params.id)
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
    
    // Validate student exists
    const student = await StudentRegistration.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Handle password update if provided
    const updateData = { ...req.body };
    if (updateData.password) {
      if (updateData.password.length < 6 || updateData.password.length > 12) {
        return res.status(400).json({ 
          message: 'Validation error', 
          details: ['Password must be between 6 and 12 characters'] 
        });
      }
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    } else {
      delete updateData.password; // Don't update password if not provided
    }

    // Update metadata
    updateData.metadata = updateDocumentMetadata(req, student.metadata);

    // Update student
    const updatedStudent = await StudentRegistration.findByIdAndUpdate(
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

    if (req.body.subjects) {
      // Update subject enrollments
      await SubjectEnrollment.updateMany(
        { student_id: id },
        { is_deleted: true }
      );

      const academicDetails = {
        branch_id: updateData.branch_id,
        year_id: updateData.year_id,
        batch_id: updateData.batch_id,
        division_id: updateData.division_id
      };

      await createEnrollments(id, req.body.subjects, academicDetails, req);
    }

    res.json(updatedStudent);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({
      message: 'Error updating student',
      error: error.message
    });
  }
};
