import ExamMarks from '../models/ExamMarks.model.js';
import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import mongoose from 'mongoose';
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';
import Registers from '../models/Registers.model.js';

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

    if (!faculty_ids || !Array.isArray(faculty_ids) || faculty_ids.length === 0) {
      throw new Error('Faculty not assigned to this subject');
    }

    const operations = await Promise.all(students.map(async (student) => {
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
        throw new Error(`Marks already exist for student ${student.student_id}`);
      }

      const marksData = {
        theory: {
          marks: student.theory.isAbsent ? 0 : (student.theory.marks || 0),
          isAbsent: student.theory.isAbsent || false
        },
        practical: {
          marks: student.practical.isAbsent ? 0 : (student.practical.marks || 0),
          isAbsent: student.practical.isAbsent || false
        },
        assignment: {
          marks: student.assignment.isAbsent ? 0 : (student.assignment.marks || 0),
          isAbsent: student.assignment.isAbsent || false
        }
      };

      const totalMarks = calculateTotalMarks(marksData);
      const result = determineResult(marksData, totalMarks);

      const marksDoc = {
        examcategory,
        branch,
        year,
        division,
        subject,
        subject_code,
        faculty_ids,
        student_id: student.student_id,
        ...marksData,
        total_marks: totalMarks,
        result: result,
        status: 'Draft',
        is_deleted: false,
        is_disabled: false,
        metadata
      };

      return ExamMarks.create(marksDoc);
    }));

    res.status(201).json({
      message: 'Marks created successfully',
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
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const { examcategory, branch, year, division, subject, subject_code, faculty_ids, students } = req.body;

    // Validate required fields
    if (!examcategory || !branch || !year || !division || !subject || !students || !Array.isArray(students)) {
      throw new Error('Missing or invalid required fields');
    }

    const operations = await Promise.all(students.map(async (student) => {
      const existingMark = await ExamMarks.findOne({
        examcategory,
        branch,
        year,
        division,
        subject,
        student_id: student.student_id,
        is_deleted: false
      });

      // If no existing mark is found, create a new one
      if (!existingMark) {
        const marksData = {
          theory: {
            marks: student.theory.isAbsent ? 0 : (student.theory.marks || 0),
            isAbsent: student.theory.isAbsent || false
          },
          practical: {
            marks: student.practical.isAbsent ? 0 : (student.practical.marks || 0),
            isAbsent: student.practical.isAbsent || false
          },
          assignment: {
            marks: student.assignment.isAbsent ? 0 : (student.assignment.marks || 0),
            isAbsent: student.assignment.isAbsent || false
          }
        };

        const totalMarks = calculateTotalMarks(marksData);
        const result = determineResult(marksData, totalMarks);

        const newMarksDoc = {
          examcategory,
          branch,
          year,
          division,
          subject,
          subject_code,
          faculty_ids,
          student_id: student.student_id,
          ...marksData,
          total_marks: totalMarks,
          result: result,
          status: 'Draft',
          is_deleted: false,
          is_disabled: false,
          metadata: {
            created: createMetadataObject(user_id, ip, browser_name)
          }
        };

        return ExamMarks.create(newMarksDoc);
      }

      // If marks exist, update only changed fields
      const updateFields = {};

      if (student.changedFields?.theory) {
        updateFields.theory = {
          marks: student.theory.isAbsent ? 0 : (student.theory.marks || 0),
          isAbsent: student.theory.isAbsent || false
        };
      }

      if (student.changedFields?.practical) {
        updateFields.practical = {
          marks: student.practical.isAbsent ? 0 : (student.practical.marks || 0),
          isAbsent: student.practical.isAbsent || false
        };
      }

      if (student.changedFields?.assignment) {
        updateFields.assignment = {
          marks: student.assignment.isAbsent ? 0 : (student.assignment.marks || 0),
          isAbsent: student.assignment.isAbsent || false
        };
      }

      if (Object.keys(updateFields).length === 0) {
        return existingMark;
      }

      const totalMarks = calculateTotalMarks({
        theory: updateFields.theory || existingMark.theory,
        practical: updateFields.practical || existingMark.practical,
        assignment: updateFields.assignment || existingMark.assignment
      });

      updateFields.total_marks = totalMarks;
      updateFields.result = determineResult({
        theory: updateFields.theory || existingMark.theory,
        practical: updateFields.practical || existingMark.practical,
        assignment: updateFields.assignment || existingMark.assignment
      }, totalMarks);

      // Update metadata
      updateFields['metadata.last_updated'] = createMetadataObject(user_id, ip, browser_name);

      return ExamMarks.findByIdAndUpdate(
        existingMark._id,
        { $set: updateFields },
        { new: true }
      ).populate('student_id', 'firstName surName rollNumber');
    }));

    res.status(200).json({
      message: 'Marks updated successfully',
      data: operations
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteMarks = async (req, res) => {
  try {
    const mark = await ExamMarks.findOne({ _id: req.params.id, is_deleted: false });
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const updatedMetadata = updateDocumentMetadata(req, mark.metadata);

    await ExamMarks.findByIdAndUpdate(req.params.id, {
      is_deleted: true,
      is_disabled: true,
      deletion_date: new Date(),
      metadata: updatedMetadata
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

    const enrollmentQuery = {
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false
    };

    // Modified faculty check for allocations
    if (req.admin.role === 'faculty') {
      const facultyAllocations = await Allocation.find({
        register_ids: req.admin.adminId,
        branch_id: branch,
        year_id: year,
        division_id: division,
        is_deleted: false
      }).distinct('subject_id');

      if (!facultyAllocations.length) {
        return res.json([]); // Return empty if no allocations found
      }

      enrollmentQuery.subject_id = { $in: facultyAllocations };
    }

    const subjectMap = new Map();

    const enrollments = await SubjectEnrollment.find(enrollmentQuery)
      .populate({
        path: 'subject_id',
        select: 'name subject_code category'
      }).lean();

    const marksData = await ExamMarks.find({
      branch: branch,
      year: year,
      division: division,
      examcategory: examcategory,
      is_deleted: false
    }).distinct('subject');

    await Promise.all(
      enrollments.map(async (enrollment) => {
        const subjectId = enrollment.subject_id._id.toString();

        if (subjectMap.has(subjectId)) {
          return;
        }

        // Improved allocation query with proper faculty population
        const allocations = await Allocation.find({
          subject_id: enrollment.subject_id._id,
          branch_id: branch,
          year_id: year,
          division_id: division,
          is_deleted: false
        })
        .populate({
          path: 'register_ids',
          select: 'firstName surName',
          match: { is_deleted: false }
        })
        .lean();

        // Improved faculty name handling
        const facultyNames = allocations.reduce((names, allocation) => {
          if (allocation.register_ids) {
            const facultyList = Array.isArray(allocation.register_ids) 
              ? allocation.register_ids 
              : [allocation.register_ids];

            facultyList.forEach(faculty => {
              if (faculty && faculty.firstName && faculty.surName) {
                const fullName = `${faculty.firstName} ${faculty.surName}`.trim();
                if (!names.includes(fullName)) {
                  names.push(fullName);
                }
              }
            });
          }
          return names;
        }, []);

        const facultyIds = allocations.reduce((ids, allocation) => {
          if (allocation.register_ids) {
            const facultyList = Array.isArray(allocation.register_ids)
              ? allocation.register_ids
              : [allocation.register_ids];
            
            facultyList.forEach(faculty => {
              if (faculty && faculty._id) {
                ids.push(new mongoose.Types.ObjectId(faculty._id));
              }
            });
          }
          return ids;
        }, []);

        subjectMap.set(subjectId, {
          _id: enrollment.subject_id._id,
          name: enrollment.subject_id.name,
          subject_code: enrollment.subject_id.subject_code || '',
          category: enrollment.subject_id.category,
          facultyNames: facultyNames.length > 0 ? facultyNames.join(', ') : 'Not Assigned',
          facultyIds: facultyIds,
          hasMarks: marksData.some(id => id.toString() === enrollment.subject_id._id.toString())
        });
      })
    );

    const subjectsWithFaculty = Array.from(subjectMap.values());
    
    // Sort subjects by subject code
    const sortedSubjects = subjectsWithFaculty.sort((a, b) => 
      (a.subject_code || '').localeCompare(b.subject_code || '')
    );

    res.json(sortedSubjects);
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

    if (subject) {
      query.subject = subject;
    }

    if (student_id) {
      query.student_id = student_id;
    }

    const marks = await ExamMarks.find(query)
      .populate('student_id', 'firstName surName rollNumber')
      .populate('subject', 'name subject_code')
      .sort({ 'student_id.rollNumber': 1, 'subject.subject_code': 1 });

    if (student_id) {
      const enrollments = await SubjectEnrollment.find({
        student_id,
        branch_id: branch,
        year_id: year,
        division_id: division,
        is_deleted: false
      }).populate('subject_id', 'name subject_code');

      const marksMap = new Map(marks.map(mark => [mark.subject._id.toString(), mark]));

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
    const { branch, year, division, examCategory, student_id } = req.query;

    const { role, adminId } = req.admin;
    const studentFilter = role === 'student' ? { _id: adminId } :
      student_id ? { _id: student_id } : {};

    const studentsQuery = {
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false,
      is_disabled: false,
      ...studentFilter
    };

    const students = await Registers.find(studentsQuery)
      .select('firstName surName rollNumber')
      .sort({ rollNumber: 1 })
      .lean();

    const subjectEnrollments = await SubjectEnrollment.find({
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false
    })
      .populate('subject_id', 'name subject_code part')
      .lean();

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

    const processedSubjects = {
      A: [],
      B: []
    };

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
      students: studentsData
    });

  } catch (error) {
    console.error('Error in getConsolidatedMarks:', error);
    res.status(500).json({
      message: 'Failed to fetch consolidated marks',
      error: error.message
    });
  }
};
