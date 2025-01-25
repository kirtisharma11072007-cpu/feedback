import mongoose from 'mongoose';
import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import StudentRegistration from '../models/StudentRegistration.model.js';
import ConductedClass from '../models/ConductedClass.model.js';

export const getAllocationsBySearchCriteria = async (req, res) => {
  try {
    const { branch_id, year_id, division_id, date } = req.query;

    // Build base query
    const query = {
      is_deleted: false,
      branch_id: new mongoose.Types.ObjectId(branch_id),
      year_id: new mongoose.Types.ObjectId(year_id),
      division_id: new mongoose.Types.ObjectId(division_id)
    };

    // If date is provided, get the day name and handle day matching
    if (date) {
      const queryDate = new Date(date);
      const dayName = queryDate.toLocaleString('en-us', { weekday: 'long' });
      
      // Find any conducted classes for this date to exclude them
      const conductedClasses = await ConductedClass.find({
        date: {
          $gte: new Date(queryDate.setHours(0,0,0,0)),
          $lte: new Date(queryDate.setHours(23,59,59,999))
        },
        branch_id: query.branch_id,
        year_id: query.year_id,
        division_id: query.division_id,
        is_deleted: false
      }).select('allocation_id');

      const conductedAllocationIds = conductedClasses.map(cc => cc.allocation_id);

      // Add conditions for day and exclude already conducted classes
      query.$and = [
        {
          $or: [
            { day: dayName },
            { day: { $exists: false } },
            { day: null }
          ]
        },
        {
          _id: { $nin: conductedAllocationIds }
        }
      ];
    }

    console.log('Final query:', JSON.stringify(query, null, 2));

    const allocations = await Allocation.find(query)
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate('subject_id', 'name')
      .populate('register_ids', 'name');

    res.json(allocations);
  } catch (error) {
    console.error('Error in getAllocationsBySearchCriteria:', error);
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
