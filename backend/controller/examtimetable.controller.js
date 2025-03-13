import ExamTimeTable from '../models/ExamTimeTable.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import Register from '../models/Registers.model.js';
import { extractRequestMetadata, createMetadataObject } from '../utils/metadata.utils.js';

export const getExamTimeTable = async (req, res) => {
  try {
    const { role, adminId } = req.admin;

    let timetableQuery = { is_deleted: false };
    let populateQuery = [
      { path: 'examCategory', select: 'category code type' },
      { path: 'subject', select: 'name subject_code' }
    ];

    if (role === 'student') {
      const studentEnrollments = await SubjectEnrollment.find({
        student_id: adminId,
        is_deleted: false
      }).distinct('subject_id');

      timetableQuery.subject = { $in: studentEnrollments };
    }

    const timetable = await ExamTimeTable.find(timetableQuery)
      .populate(populateQuery)
      .sort({ 'date': 1 });

    res.status(200).json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam timetable', error: error.message });
  }
};

export const getExamTimeTableById = async (req, res) => {
  try {
    const { id } = req.params;
    const timetable = await ExamTimeTable.findOne({ _id: id, is_deleted: false })
      .populate('examCategory')
      .populate('subject');
    if (!timetable) {
      return res.status(404).json({ message: 'Exam timetable entry not found' });
    }
    res.status(200).json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam timetable entry', error: error.message });
  }
};

export const createExamTimeTable = async (req, res) => {
  try {
    const { records } = req.body;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    const recordsWithMetadata = records.map(record => ({
      ...record,
      metadata: {
        created: createMetadataObject(user_id, ip, browser_name)
      }
    }));

    const result = await ExamTimeTable.insertMany(recordsWithMetadata);
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error creating exam timetable entries', error: error.message });
  }
};

export const updateExamTimeTableByExamCategory = async (req, res) => {
  try {
    const { examCategoryId } = req.params;
    const { records } = req.body;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    const updatePromises = records.map(async (record) => {
      const existingRecord = await ExamTimeTable.findOne({
        examCategory: examCategoryId,
        subject: record.subject,
        is_deleted: false
      });

      if (existingRecord) {
        const updates = {
          type: record.type,
          date: record.date,
          timeFrom: record.timeFrom,
          timeTo: record.timeTo,
          'metadata.last_updated': createMetadataObject(user_id, ip, browser_name)
        };

        return ExamTimeTable.findByIdAndUpdate(
          existingRecord._id,
          { $set: updates },
          { new: true }
        );
      } else {
        return ExamTimeTable.create({
          ...record,
          examCategory: examCategoryId,
          metadata: {
            created: createMetadataObject(user_id, ip, browser_name)
          }
        });
      }
    });

    await Promise.all(updatePromises);
    
    const updatedRecords = await ExamTimeTable.find({ 
      examCategory: examCategoryId,
      is_deleted: false 
    })
      .populate('examCategory')
      .populate('subject');

    res.status(200).json(updatedRecords);
  } catch (error) {
    res.status(500).json({ 
      message: 'Error updating exam timetable', 
      error: error.message 
    });
  }
};

export const getExamTimeTableByExamCategory = async (req, res) => {
  try {
    const { examCategoryId } = req.params;
    const { role, adminId } = req.admin;

    let timetableQuery = {
      examCategory: examCategoryId,
      is_deleted: false
    };

    if (role === 'student') {
      const studentEnrollments = await SubjectEnrollment.find({
        student_id: adminId,
        is_deleted: false
      }).distinct('subject_id');

      timetableQuery.subject = { $in: studentEnrollments };
    }

    const timetable = await ExamTimeTable.find(timetableQuery)
      .populate('examCategory', 'category code type')
      .populate('subject', 'name subject_code')
      .sort({ date: 1 });

    res.status(200).json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam timetable', error: error.message });
  }
};

export const deleteExamTimeTableByExamCategory = async (req, res) => {
  try {
    const { examCategoryId } = req.params;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    const result = await ExamTimeTable.updateMany(
      { examCategory: examCategoryId, is_deleted: false },
      {
        $set: {
          is_deleted: true,
          is_disabled: true,
          'metadata.last_updated': createMetadataObject(user_id, ip, browser_name)
        }
      }
    );
    if (result.modifiedCount === 0) {
      return res.status(404).json({ message: 'No exam timetable entries found for this exam category' });
    }
    res.status(200).json({ message: 'Exam timetable entries deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting exam timetable entries', error: error.message });
  }
};

export const getHallTicketData = async (req, res) => {
  try {
    const { branch_id, year_id, examCategory } = req.query;

    if (!branch_id || !year_id || !examCategory) {
      return res.status(400).json({ 
        message: 'Missing required parameters: branch_id, year_id, examCategory' 
      });
    }

    // Get students first
    const students = await Register.find({
      branch_id,
      year_id,
      is_deleted: false,
      is_disabled: false
    })
    .sort({ rollNumber: 1 })
    .select('firstName surName fullName rollNumber universityRollNumber')
    .lean();

    // Get subject enrollments for all students
    const studentIds = students.map(s => s._id);
    const enrollments = await SubjectEnrollment.find({
      student_id: { $in: studentIds },
      branch_id,
      year_id,
      is_deleted: false
    })
    .select('student_id subject_id')
    .lean();

    // Create enrollment map for quick lookup
    const studentEnrollmentMap = {};
    enrollments.forEach(enrollment => {
      if (!studentEnrollmentMap[enrollment.student_id]) {
        studentEnrollmentMap[enrollment.student_id] = new Set();
      }
      studentEnrollmentMap[enrollment.student_id].add(enrollment.subject_id.toString());
    });

    // Get full timetable
    const timetable = await ExamTimeTable.find({
      examCategory,
      is_deleted: false
    })
    .populate('subject', 'name subject_code')
    .sort({ date: 1 })
    .lean();

    // Map each student's data with their enrolled subjects from timetable
    const studentsWithSubjects = students.map(student => {
      const enrolledSubjectIds = studentEnrollmentMap[student._id] || new Set();
      const studentTimetable = timetable.filter(exam => 
        enrolledSubjectIds.has(exam.subject._id.toString())
      );

      return {
        ...student,
        timetable: studentTimetable
      };
    });

    res.status(200).json({
      students: studentsWithSubjects,
      timetable // Keeping full timetable for reference if needed
    });

  } catch (error) {
    console.error('Error fetching hall ticket data:', error);
    res.status(500).json({ 
      message: 'Error fetching hall ticket data',
      error: error.message 
    });
  }
};