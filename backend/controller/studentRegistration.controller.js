import StudentRegistration from '../models/StudentRegistration.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import bcrypt from 'bcryptjs';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

const createEnrollments = async (studentId, subjects, academicDetails, req) => {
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

const updateEnrollments = async (studentId, subjects, academicDetails, req) => {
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
    // Check for existing student (this is a business rule, not validation)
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

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    // Create student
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
    const student = await StudentRegistration.findById(id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!req.admin?.adminId) {
      return res.status(401).json({ message: 'User ID is required for metadata' });
    }

    const updateData = { ...req.body };
    
    // Initialize metadata
    try {
      const metadata = student.metadata ? 
        updateDocumentMetadata(req, student.metadata) : 
        initializeMetadata(req);
      updateData.metadata = metadata;
    } catch (metadataError) {
      console.error('Metadata error:', metadataError);
      return res.status(400).json({
        message: 'Error handling metadata',
        error: metadataError.message
      });
    }

    // Handle password if present
    if (updateData.password) {
      if (updateData.password.length < 6 || updateData.password.length > 12) {
        return res.status(400).json({
          message: 'Password must be between 6 and 12 characters'
        });
      }
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    } else {
      delete updateData.password;
    }

    // Handle subject enrollments if present
    if (updateData.subjects) {
      const academicDetails = {
        branch_id: updateData.branch_id || student.branch_id,
        year_id: updateData.year_id || student.year_id,
        batch_id: updateData.batch_id || student.batch_id,
        division_id: updateData.division_id || student.division_id
      };

      await updateEnrollments(id, updateData.subjects, academicDetails, req);
    }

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

    res.json(updatedStudent);
  } catch (error) {
    console.error('Update error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Error updating student',        error: 'Student is already enrolled in one or more subjects'      });    }
    res.status(500).json({
      message: 'Error updating student',
      error: error.message
    });
  }
};

export const getStudentByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const student = await StudentRegistration.findOne({ 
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
