import mongoose from 'mongoose';

import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import StudentRegistration from '../models/StudentRegistration.model.js';
import Subject from '../models/Subject.model.js';
import ConductedClass from '../models/ConductedClass.model.js';
import Absent from '../models/Absent.model.js';

export const getAllocationsBySearchCriteria = async (req, res) => {
  try {
    const { branch_id, year_id, division_id, date } = req.query;
    const { adminId, role } = req.admin;

    const query = {
      is_deleted: false,
      branch_id: new mongoose.Types.ObjectId(branch_id),
      year_id: new mongoose.Types.ObjectId(year_id),
      division_id: new mongoose.Types.ObjectId(division_id)
    };

    if (role === 'faculty') {
      query.register_ids = adminId;
    }

    if (date) {
      const queryDate = new Date(date);
      const dayName = queryDate.toLocaleString('en-us', { weekday: 'long' });
      
      const conductedClassesQuery = {
        date: {
          $gte: new Date(queryDate.setHours(0,0,0,0)),
          $lte: new Date(queryDate.setHours(23,59,59,999))
        },
        branch_id: query.branch_id,
        year_id: query.year_id,
        division_id: query.division_id,
        is_deleted: false
      };

      if (role === 'faculty') {
        conductedClassesQuery.faculty_id = adminId;
      }

      const conductedClasses = await ConductedClass.find(conductedClassesQuery)
        .select('allocation_id');

      const conductedAllocationIds = conductedClasses.map(cc => cc.allocation_id);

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

    const enrollments = await SubjectEnrollment.find({
      branch_id,
      year_id,
      division_id,
      subject_id,
      is_deleted: false,
      ...(batch_id ? { batch_id } : {})
    }).select('student_id');

    const studentIds = enrollments.map(e => e.student_id);

    const students = await StudentRegistration.find({
      _id: { $in: studentIds },
      is_deleted: false,
      is_disabled: false
    })
    .select('firstName surName rollNumber universityRollNumber')
    .sort({ rollNumber: 1 });

    res.json(students);
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching students',
      error: error.message
    });
  }
};

export const generateSingleReport = async (req, res) => {
    try {
        const { startDate, endDate, branch_id, year_id, division_id } = req.query;

        // First, get all enrollments for the given criteria to determine which subjects to show
        const enrollments = await SubjectEnrollment.find({
            branch_id,
            year_id,
            division_id,
            is_deleted: false
        }).populate('subject_id').lean();

        // Get unique subject IDs from enrollments
        const enrolledSubjectIds = [...new Set(enrollments.map(e => e.subject_id._id.toString()))];

        // Get only enrolled subjects, sorted by part and subject_code
        const subjects = await Subject.find({
            _id: { $in: enrolledSubjectIds },
            is_deleted: false
        }).sort({
            part: 1,
            subject_code: 1
        }).lean();

        // Get conducted classes only for enrolled subjects
        const conductedClasses = await ConductedClass.aggregate([
            {
                $match: {
                    date: {
                        $gte: new Date(startDate),
                        $lte: new Date(endDate)
                    },
                    branch_id: new mongoose.Types.ObjectId(branch_id),
                    year_id: new mongoose.Types.ObjectId(year_id),
                    division_id: new mongoose.Types.ObjectId(division_id),
                    subject_id: { $in: subjects.map(s => s._id) },
                    is_deleted: false
                }
            },
            {
                $group: {
                    _id: '$subject_id',
                    totalClasses: { $sum: 1 }
                }
            }
        ]);

        const students = await StudentRegistration.find({
            branch_id,
            year_id,
            division_id,
            is_deleted: false
        })
        .sort({ rollNumber: 1 })
        .select('rollNumber firstName surName fullName')
        .lean();

        // Get absences only for enrolled subjects
        const absences = await Absent.find({
            date: { $gte: new Date(startDate), $lte: new Date(endDate) },
            branch_id,
            year_id,
            division_id,
            subject_id: { $in: subjects.map(s => s._id) },
            is_deleted: false
        }).lean();

        // Create a map of student enrollments
        const studentSubjects = new Map();
        enrollments.forEach(enrollment => {
            if (!studentSubjects.has(enrollment.student_id.toString())) {
                studentSubjects.set(enrollment.student_id.toString(), new Set());
            }
            studentSubjects.get(enrollment.student_id.toString()).add(enrollment.subject_id._id.toString());
        });

        // Calculate attendance for each student and their enrolled subjects
        const attendanceData = students.map(student => {
            const subjectAttendance = {};
            const enrolledSubjects = studentSubjects.get(student._id.toString()) || new Set();

            subjects.forEach(subject => {
                // Only include attendance for enrolled subjects
                if (enrolledSubjects.has(subject._id.toString())) {
                    const totalClasses = conductedClasses.find(cc => cc._id.toString() === subject._id.toString())?.totalClasses || 0;
                    const totalAbsences = absences.filter(abs => 
                        abs.student_id.toString() === student._id.toString() &&
                        abs.subject_id.toString() === subject._id.toString()
                    ).length;

                    const present = totalClasses - totalAbsences;
                    const percentage = totalClasses === 0 ? 0 : 
                        Math.round((present / totalClasses) * 100);

                    subjectAttendance[subject.name] = {
                        present,
                        total: totalClasses,
                        percentage
                    };
                }
            });

            return {
                rollNumber: student.rollNumber,
                fullName: student.fullName,
                subjects: subjectAttendance
            };
        });

        res.json({
            subjects: subjects,
            totalClasses: Object.fromEntries(
                conductedClasses.map(cc => [cc._id, cc.totalClasses])
            ),
            students: attendanceData
        });

    } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({
            message: 'Error generating attendance report',
            error: error.message
        });
    }
};

export const getStudentAttendanceReport = async (req, res) => {
    try {
        const { startDate, endDate, student_id, branch_id, year_id, division_id } = req.query;

        if (!startDate || !endDate || !student_id || !branch_id || !year_id || !division_id) {
            return res.status(400).json({ message: 'All parameters are required' });
        }

        const enrollments = await SubjectEnrollment.find({
            student_id,
            branch_id,
            year_id,
            division_id,
            is_deleted: false
        }).populate('subject_id', 'name subject_code part').lean();

        const subjectMap = new Map();
        enrollments.forEach(enrollment => {
            if (enrollment.subject_id) {
                subjectMap.set(enrollment.subject_id._id.toString(), {
                    _id: enrollment.subject_id._id,
                    name: enrollment.subject_id.name,
                    subject_code: enrollment.subject_id.subject_code,
                    part: enrollment.subject_id.part || 'A'
                });
            }
        });

        const subjects = {
            A: [],
            B: []
        };

        Array.from(subjectMap.values()).forEach(subject => {
            if (subject.part.toUpperCase() === 'B') {
                subjects.B.push(subject);
            } else {
                subjects.A.push(subject);
            }
        });

        subjects.A.sort((a, b) => a.subject_code.localeCompare(b.subject_code));
        subjects.B.sort((a, b) => a.subject_code.localeCompare(b.subject_code));

        // Get total conducted classes for each subject
        const conductedClasses = await ConductedClass.aggregate([
            {
                $match: {
                    date: {
                        $gte: new Date(startDate),
                        $lte: new Date(endDate)
                    },
                    branch_id: new mongoose.Types.ObjectId(branch_id),
                    year_id: new mongoose.Types.ObjectId(year_id),
                    division_id: new mongoose.Types.ObjectId(division_id),
                    subject_id: {
                        $in: Array.from(subjectMap.keys()).map(id => new mongoose.Types.ObjectId(id))
                    },
                    is_deleted: false
                }
            },
            {
                $group: {
                    _id: '$subject_id',
                    totalClasses: { $sum: 1 }
                }
            }
        ]);

        // Get absences for the student
        const absences = await Absent.find({
            date: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            },
            student_id,
            branch_id,
            year_id,
            division_id,
            subject_id: {
                $in: Array.from(subjectMap.keys()).map(id => new mongoose.Types.ObjectId(id))
            },
            is_deleted: false
        }).lean();

        // Calculate attendance for each subject
        const student = await StudentRegistration.findById(student_id)
            .select('rollNumber firstName surName fullName')
            .lean();

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        const studentSubjects = {};
        Array.from(subjectMap.values()).forEach(subject => {
            const totalClasses = conductedClasses.find(cc => 
                cc._id.toString() === subject._id.toString()
            )?.totalClasses || 0;

            const totalAbsences = absences.filter(abs => 
                abs.subject_id.toString() === subject._id.toString()
            ).length;

            const present = totalClasses - totalAbsences;
            const percentage = totalClasses === 0 ? 0 : 
                Math.round((present / totalClasses) * 100);

            studentSubjects[subject.name] = {
                present,
                total: totalClasses,
                percentage
            };
        });

        const response = {
            subjects,
            totalClasses: Object.fromEntries(
                conductedClasses.map(cc => [cc._id, cc.totalClasses])
            ),
            students: [{
                rollNumber: student.rollNumber,
                fullName: student.fullName || `${student.firstName} ${student.surName}`,
                subjects: studentSubjects
            }]
        };

        res.json(response);
    } catch (error) {
        console.error('Error generating student attendance report:', error);
        res.status(500).json({
            message: 'Error generating attendance report',
            error: error.message
        });
    }
};
