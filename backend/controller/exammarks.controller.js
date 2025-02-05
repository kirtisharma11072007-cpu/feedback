import ExamMarks from '../models/ExamMarks.model.js';
import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import StudentRegistration from '../models/StudentRegistration.model.js';
import mongoose from 'mongoose';
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';

export const createMarks = async (req, res) => {
  try {
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const metadata = {
      created: createMetadataObject(user_id, ip, browser_name)
    };

    const { examcategory, branch, year, division, subject, subject_code, faculty_ids, students } = req.body;

    if (!examcategory || !branch || !year || !division || !subject || !subject_code || !students || !Array.isArray(students) || students.length === 0) {
      throw new Error('Missing or invalid required fields');
    }

    // Add validation for faculty_ids
    if (!faculty_ids || !Array.isArray(faculty_ids) || faculty_ids.length === 0) {
      throw new Error('Faculty not assigned to this subject');
    }

    // Validate student data structure
    students.forEach((student, index) => {
      if (!student.student_id || !student.theory || !student.practical || !student.assignment) {
        throw new Error(`Invalid student data at index ${index}`);
      }
    });

    // Process students in batches to handle both creation and updates
    const operations = await Promise.all(students.map(async (student) => {
      const studentData = {
        theory: {
          marks: student.theory.isAbsent ? 0 : (student.theory.marks || 0),
          isAbsent: student.theory.isAbsent
        },
        practical: {
          marks: student.practical.isAbsent ? 0 : (student.practical.marks || 0),
          isAbsent: student.practical.isAbsent
        },
        assignment: {
          marks: student.assignment.isAbsent ? 0 : (student.assignment.marks || 0),
          isAbsent: student.assignment.isAbsent
        }
      };

      const totalMarks = calculateTotalMarks(studentData);

      const marksDoc = {
        examcategory,
        branch,
        year,
        division,
        subject,
        subject_code,
        faculty_ids,
        student_id: student.student_id,
        ...studentData,
        total_marks: totalMarks,
        result: determineResult(studentData, totalMarks),
        status: 'Draft',
        is_deleted: false,
        is_disabled: false
      };

      // Check if marks already exist for this student
      const existingMarks = await ExamMarks.findOne({
        examcategory,
        branch,
        year,
        division,
        subject,
        student_id: student.student_id,
        is_deleted: false
      });

      if (existingMarks) {
        // Update existing marks
        marksDoc.metadata = {
          ...existingMarks.metadata,
          last_updated: createMetadataObject(user_id, ip, browser_name)
        };
        return ExamMarks.findByIdAndUpdate(
          existingMarks._id,
          marksDoc,
          { new: true }
        );
      } else {
        // Create new marks
        marksDoc.metadata = metadata;
        return ExamMarks.create(marksDoc);
      }
    }));

    res.status(200).json({
      message: 'Marks saved successfully',
      data: operations
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const calculateTotalMarks = (student) => {
  if (!student || typeof student !== 'object') {
    return 0;
  }
  let total = 0;
  if (!student.theory?.isAbsent) total += Number(student.theory?.marks || 0);
  if (!student.practical?.isAbsent) total += Number(student.practical?.marks || 0);
  if (!student.assignment?.isAbsent) total += Number(student.assignment?.marks || 0);
  return total;
};

const determineResult = (student, totalMarks) => {
  if (!student || typeof student !== 'object') {
    return 'Fail';
  }
  if (student.theory?.isAbsent && student.practical?.isAbsent && student.assignment?.isAbsent) {
    return 'Absent';
  }
  return totalMarks >= 35 ? 'Pass' : 'Fail';
};

export const getMarks = async (req, res) => {
  try {
    const {
      examcategory,
      branch,
      year,
      division,
      subject,
      student_id,
      status
    } = req.query;

    const query = {
      is_deleted: false,
      is_disabled: false
    };

    if (examcategory) query.examcategory = examcategory;
    if (branch) query.branch = branch;
    if (year) query.year = year;
    if (division) query.division = division;
    if (subject) query.subject = subject;
    if (student_id) query.student_id = student_id;
    if (status) query.status = status;

    const marks = await ExamMarks.find(query)
      .populate('examcategory', 'category code')
      .populate('branch', 'name')
      .populate('year', 'name')
      .populate('division', 'name')
      .populate('subject', 'name subject_code')
      .populate('faculty_ids', 'name')
      .populate('student_id', 'firstName surName rollNumber')
      .sort({ 'student_id.rollNumber': 1 });

    res.json(marks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMarkById = async (req, res) => {
  try {
    const mark = await ExamMarks.findById(req.params.id)
      .populate('examcategory', 'category code')
      .populate('branch', 'name')
      .populate('year', 'name')
      .populate('division', 'name')
      .populate('subject', 'name subject_code')
      .populate('faculty_ids', 'name')
      .populate('student_id', 'firstName surName rollNumber');
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    res.json(mark);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMarks = async (req, res) => {
  try {
    const mark = await ExamMarks.findById(req.params.id);
    if (!mark) throw new Error('Mark not found');
    if (mark.is_deleted || mark.is_disabled) throw new Error('Mark is deleted or disabled');

    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    mark.metadata.last_updated = createMetadataObject(user_id, ip, browser_name);

    const updates = {
      ...req.body,
      metadata: mark.metadata
    };

    if (req.body.theory || req.body.practical || req.body.assignment) {
      const totalMarks = calculateTotalMarks({
        theory: req.body.theory || mark.theory,
        practical: req.body.practical || mark.practical,
        assignment: req.body.assignment || mark.assignment
      });
      updates.total_marks = totalMarks;
      updates.result = determineResult({
        theory: req.body.theory || mark.theory,
        practical: req.body.practical || mark.practical,
        assignment: req.body.assignment || mark.assignment
      }, totalMarks);
    }

    const updatedMark = await ExamMarks.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    res.json(updatedMark);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteMarks = async (req, res) => {
  try {
    const mark = await ExamMarks.findById(req.params.id);
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    if (mark.is_deleted) return res.status(400).json({ message: 'Mark is already deleted' });

    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    mark.metadata.last_updated = createMetadataObject(user_id, ip, browser_name);

    await ExamMarks.findByIdAndUpdate(req.params.id, {
      is_deleted: true,
      metadata: mark.metadata
    });

    res.json({ message: 'Mark deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getSubjectsWithFaculty = async (req, res) => {
  try {
    const branch = req.query.branch || req.query.branch_id;
    const year = req.query.year || req.query.year_id;
    const division = req.query.division || req.query.division_id;
    const examcategory = req.query.examcategory || req.query.exam_category;

    if (!branch || !year || !division || !examcategory) {
      return res.status(400).json({
        message: 'Missing required parameters'
      });
    }

    // Base query for subject enrollments
    const enrollmentQuery = {
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false
    };

    // If user is faculty, get only their allocated subjects
    if (req.admin.role === 'faculty') {
      const facultyAllocations = await Allocation.find({
        register_ids: req.admin.adminId,
        branch_id: branch,
        year_id: year,
        division_id: division,
        is_deleted: false
      }).distinct('subject_id');

      enrollmentQuery.subject_id = { $in: facultyAllocations };
    }

    // Use a Map to track unique subjects
    const subjectMap = new Map();

    // Get the subject enrollments with faculty filter
    const enrollments = await SubjectEnrollment.find(enrollmentQuery)
      .populate({
        path: 'subject_id',
        select: 'name subject_code category'
      }).lean();

    // Get the marks data
    const marksData = await ExamMarks.find({
      branch: branch,
      year: year,
      division: division,
      examcategory: examcategory,
      is_deleted: false
    }).distinct('subject');

    // Process each enrollment
    await Promise.all(
      enrollments.map(async (enrollment) => {
        const subjectId = enrollment.subject_id._id.toString();

        // Skip if we've already processed this subject
        if (subjectMap.has(subjectId)) {
          return;
        }

        // Get faculty allocations for this subject
        const allocations = await Allocation.find({
          subject_id: enrollment.subject_id._id,
          branch_id: branch,
          year_id: year,
          division_id: division,
          is_deleted: false
        })
          .populate('register_ids', 'name')
          .lean();

        const facultyInfo = allocations.reduce((acc, allocation) => {
          if (allocation.register_ids) {
            const faculty = Array.isArray(allocation.register_ids)
              ? allocation.register_ids
              : [allocation.register_ids];
            faculty.forEach(f => {
              if (f && f._id && f.name) {
                acc.set(f._id.toString(), f.name);
              }
            });
          }
          return acc;
        }, new Map());

        const facultyNames = Array.from(facultyInfo.values());
        const facultyIds = Array.from(facultyInfo.keys()).map(id => new mongoose.Types.ObjectId(id));

        subjectMap.set(subjectId, {
          _id: enrollment.subject_id._id,
          name: enrollment.subject_id.name,
          subject_code: enrollment.subject_id.subject_code || '',
          category: enrollment.subject_id.category,
          facultyNames: facultyNames.join(', ') || 'Not Assigned',
          facultyIds: facultyIds,
          hasMarks: marksData.some(id => id.toString() === enrollment.subject_id._id.toString())
        });
      })
    );

    // Convert Map to array and send response
    const subjectsWithFaculty = Array.from(subjectMap.values());

    res.json(subjectsWithFaculty);
  } catch (error) {
    console.error('Error fetching subjects with faculty:', error);
    res.status(500).json({
      message: 'Error fetching subjects',
      error: error.message
    });
  }
};

export const publishMarks = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('Invalid or empty marks IDs array');
    }

    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const lastUpdated = createMetadataObject(user_id, ip, browser_name);

    const updatePromises = ids.map(async (id) => {
      const mark = await ExamMarks.findById(id);
      if (mark && mark.status === 'Draft' && !mark.is_deleted && !mark.is_disabled) {
        mark.status = 'Published'; mark.metadata.last_updated = lastUpdated;
        return mark.save();
      }
      return null;
    });

    const results = await Promise.all(updatePromises);
    const publishedCount = results.filter(result => result !== null).length;

    res.json({ message: `Published ${publishedCount} marks successfully` });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getMarksBySubject = async (req, res) => {
  try {
    const { examcategory, branch, year, division, subject, student_id } = req.query;

    const query = {
      is_deleted: false,
      branch,
      year,
      division,
      examcategory
    };

    // Add subject filter only if it's provided
    if (subject) {
      query.subject = subject;
    }

    // Add student filter if provided
    if (student_id) {
      query.student_id = student_id;
    }

    const marks = await ExamMarks.find(query)
      .populate('student_id', 'firstName surName rollNumber')
      .populate('subject', 'name subject_code')
      .sort({ 'student_id.rollNumber': 1, 'subject.subject_code': 1 });

    // If student_id is provided, enrich the response with subject details for empty marks
    if (student_id) {
      // Get all enrolled subjects for the student
      const enrollments = await SubjectEnrollment.find({
        student_id,
        branch_id: branch,
        year_id: year,
        division_id: division,
        is_deleted: false
      }).populate('subject_id', 'name subject_code');

      // Create a map of existing marks by subject ID
      const marksMap = new Map(marks.map(mark => [mark.subject._id.toString(), mark]));

      // Create response including all subjects, with empty marks for subjects without entries
      const response = enrollments.map(enrollment => {
        const subjectId = enrollment.subject_id._id.toString();
        const existingMark = marksMap.get(subjectId);

        if (existingMark) {
          return {
            ...existingMark.toObject(),
            subject_name: enrollment.subject_id.name,
            subject_code: enrollment.subject_id.subject_code
          };
        }

        return {
          subject: enrollment.subject_id._id,
          subject_name: enrollment.subject_id.name,
          subject_code: enrollment.subject_id.subject_code,
          theory: { marks: undefined, isAbsent: false },
          practical: { marks: undefined, isAbsent: false },
          assignment: { marks: undefined, isAbsent: false },
          total_marks: 0
        };
      });

      return res.json(response.sort((a, b) => a.subject_code.localeCompare(b.subject_code)));
    }

    res.json(marks);
  } catch (error) {
    console.error('Error in getMarksBySubject:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getConsolidatedMarks = async (req, res) => {
  try {
    const { branch, year, division, examCategory, page = 1, limit = 10 } = req.query;
    
    // Calculate skip value for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get total count first
    const totalStudents = await StudentRegistration.countDocuments({
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false,
      is_disabled: false
    });

    // Get paginated students
    const students = await StudentRegistration.find({
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false,
      is_disabled: false
    })
      .select('firstName surName rollNumber')
      .sort({ rollNumber: 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // 2. Get all subject enrollments for these students
    const subjectEnrollments = await SubjectEnrollment.find({
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false
    })
      .populate('subject_id', 'name subject_code part')
      .lean();

    // 3. Get all marks for these students in this exam category
    const marks = await ExamMarks.find({
      branch,
      year,
      division,
      examcategory: examCategory,
      is_deleted: false,
      is_disabled: false
    })
      .populate('subject', 'name subject_code part')
      .lean();

    // Organize subjects by part (A/B)
    const processedSubjects = {
      A: [],
      B: []
    };

    // Create unique subject map
    const uniqueSubjects = new Map();
    subjectEnrollments.forEach(enrollment => {
      if (enrollment.subject_id && !uniqueSubjects.has(enrollment.subject_id._id.toString())) {
        const subject = {
          _id: enrollment.subject_id._id,
          subject_code: enrollment.subject_id.subject_code,
          name: enrollment.subject_id.name,
          part: (enrollment.subject_id.part || 'A').toUpperCase()
        };
        uniqueSubjects.set(subject._id.toString(), subject);

        if (subject.part === 'B') {
          processedSubjects.B.push(subject);
        } else {
          processedSubjects.A.push(subject);
        }
      }
    });

    // Sort subjects by subject code
    processedSubjects.A.sort((a, b) => a.subject_code.localeCompare(b.subject_code));
    processedSubjects.B.sort((a, b) => a.subject_code.localeCompare(b.subject_code));

    // Process student marks
    const studentsData = students.map(student => {
      // Get all marks for this student
      const studentMarks = marks.filter(mark =>
        mark.student_id.toString() === student._id.toString()
      );

      // Create marks map for easy access
      const marksMap = new Map(
        studentMarks.map(mark => [mark.subject._id.toString(), mark])
      );

      // Initialize marks object with all subjects
      const marksObject = {};
      uniqueSubjects.forEach(subject => {
        const mark = marksMap.get(subject._id.toString());
        if (mark) {
          const total = calculateTotalMarks({
            theory: mark.theory,
            practical: mark.practical,
            assignment: mark.assignment
          });

          marksObject[subject.subject_code] = {
            total,
            theory: mark.theory?.isAbsent ? 'AB' : (mark.theory?.marks ?? '-'),
            practical: mark.practical?.isAbsent ? 'AB' : (mark.practical?.marks ?? '-'),
            assignment: mark.assignment?.isAbsent ? 'AB' : (mark.assignment?.marks ?? '-')
          };
        } else {
          marksObject[subject.subject_code] = {
            total: 0,
            theory: '-',
            practical: '-',
            assignment: '-'
          };
        }
      });

      // Calculate total marks and result
      const totalMarks = Object.values(marksObject).reduce((sum, mark) =>
        sum + (typeof mark.total === 'number' ? mark.total : 0), 0
      );

      const hasFailOrAbsent = studentMarks.some(mark =>
        mark.result === 'Fail' || mark.result === 'Absent'
      );

      return {
        rollNumber: student.rollNumber,
        studentName: `${student.firstName} ${student.surName}`.trim(),
        marks: marksObject,
        totalMarks,
        result: hasFailOrAbsent ? 'Fail' : 'Pass'
      };
    });

    res.json({
      subjects: processedSubjects,
      students: studentsData,
      totalStudents,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalStudents / parseInt(limit))
    });

  } catch (error) {
    console.error('Error in getConsolidatedMarks:', error);
    res.status(500).json({
      message: 'Failed to fetch consolidated marks',
      error: error.message
    });
  }
};
