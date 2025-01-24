import mongoose from 'mongoose';
import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import StudentRegistration from '../models/StudentRegistration.model.js';

export const getAllocationsBySearchCriteria = async (req, res) => {
  try {
    const { branch_id, year_id, division_id, date } = req.query;
    
    const query = {
      is_deleted: false,
      branch_id: new mongoose.Types.ObjectId(branch_id),
      year_id: new mongoose.Types.ObjectId(year_id),
      division_id: new mongoose.Types.ObjectId(division_id)
    };

    if (date) {
      const dayName = new Date(date).toLocaleString('en-us', { weekday: 'long' });
      console.log('Day of the week:', dayName);
      query.$or = [
        { day: dayName },
        { day: { $exists: false } },
        { day: null }                 
      ];
    }


    const allocations = await Allocation.find(query)
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate('subject_id', 'name')
      .populate('register_ids', 'name');

    res.json(allocations);
  } catch (error) {
    res.status(500).json({ 
      message: 'Error fetching allocations',
      error: error.message 
    });
  }
};

export const getStudentsByAllocation = async (req, res) => {
  try {
    const { branch_id, year_id, division_id, subject_id, batch_id } = req.query;

    // Find students enrolled in the subject with matching criteria
    const enrollments = await SubjectEnrollment.find({
      branch_id,
      year_id,
      division_id,
      subject_id,
      is_deleted: false,
      ...(batch_id ? { batch_id } : {})
    }).select('student_id');

    // Get student IDs from enrollments
    const studentIds = enrollments.map(e => e.student_id);

    // Fetch student details
    const students = await StudentRegistration.find({
      _id: { $in: studentIds },
      is_deleted: false,
      is_disabled: false
    })
    .select('firstName surName rollNumber universityRollNumber')
    .sort({ rollNumber: 1 });

    res.json(students);
  } catch (error) {
    console.error('Error fetching students by allocation:', error);
    res.status(500).json({
      message: 'Error fetching students',
      error: error.message
    });
  }
};
