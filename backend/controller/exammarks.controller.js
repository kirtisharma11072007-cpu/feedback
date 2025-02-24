import ExamMarks from '../models/ExamMarks.model.js';
import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import mongoose from 'mongoose';
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';
import Registers from '../models/Registers.model.js';
import ExamMinMax from '../models/ExamMinMax.model.js';

const calculateGraceMarks = (marksData, criteria) => {
  const maxMarks = criteria.maxTotal || 100;
  const graceMarks = maxMarks * 0.05;
  return graceMarks;
};

const isStudentAbsent = (marksData) => {
  return marksData.theory?.isAbsent || marksData.practical?.isAbsent || marksData.assignment?.isAbsent;
};

const calculateTotalMarks = (marksData) => {
  const theoryMarks = parseFloat(marksData.theory?.marks || 0);
  const practicalMarks = parseFloat(marksData.practical?.marks || 0);
  const assignmentMarks = parseFloat(marksData.assignment?.marks || 0);
  return theoryMarks + practicalMarks + assignmentMarks;
};

const evaluateStudentResult = async (marksData, subjectCriteria) => {
  if (!marksData || marksData.length === 0) {
    return {
      result: 'Fail',
      percentage: '0.00',
      class: 'FAIL'
    };
  }

  const totalSubjects = marksData.length;
  let failCount = 0;
  let graceCount = 0;
  let isAbsent = false;
  let partATotal = 0;
  let partBTotal = 0;
  let totalMarks = 0;
  let maxMarks = 0;

  // Get examCriteria from subjectCriteria instead
  const criteria = subjectCriteria[0];
  const maxMarksPerSubject = criteria?.maxTotal || 100;

  marksData.forEach((mark) => {
    if (mark.isAbsent) {
      isAbsent = true;
    }
    if (mark.result === 'Fail') {
      failCount++;
    }
    if (mark.result === 'Grace') {
      graceCount++;
    }
    if (mark.part === 'A') {
      partATotal += mark.total || 0;
    } else if (mark.part === 'B') {
      partBTotal += mark.total || 0;
    }

    totalMarks += mark.total_marks || 0;
    maxMarks += maxMarksPerSubject;
  });

  const percentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;

  if (isAbsent || failCount > 0 || graceCount > 1) {
    return {
      result: 'Fail',
      percentage: percentage.toFixed(2),
      class: 'FAIL'
    };
  }

  let classObtained = 'FAIL';
  if (percentage >= 85) {
    classObtained = 'DISTINCTION';
  } else if (percentage >= 60) {
    classObtained = 'FIRST CLASS';
  } else if (percentage >= 50) {
    classObtained = 'SECOND CLASS';
  } else if (percentage >= 35) {
    classObtained = 'PASS';
  }

  if (graceCount === 1) {
    const partAPassingTotal = subjectCriteria.filter((s) => s.part === 'A').length * criteria.minSubjectPass;
    const partBPassingTotal = subjectCriteria.filter((s) => s.part === 'B').length * criteria.minSubjectPass;

    if (partATotal < partAPassingTotal || partBTotal < partBPassingTotal) {
      return {
        result: 'Fail',
        percentage: percentage.toFixed(2),
        class: 'FAIL'
      };
    }
  }

  return {
    result: percentage >= 35 ? 'Pass' : 'Fail',
    percentage: percentage.toFixed(2),
    class: classObtained
  };
};

export { evaluateStudentResult };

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

    const subjectCriteria = await ExamMinMax.find({
      examCategory: examcategory,
      subject: subject,
      is_deleted: false
    }).lean();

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
      let result = 'Fail';

      if (!isStudentAbsent(marksData)) {
        const criteria = subjectCriteria[0];

        if (marksData.theory.marks >= criteria.minTheory && marksData.practical.marks >= criteria.minPractical && marksData.assignment.marks >= criteria.minAssignment) {
          if (totalMarks >= criteria.minSubjectPass) {
            result = 'Pass';
          } else {
            const graceMarks = calculateGraceMarks(marksData, criteria);
            if (totalMarks + graceMarks >= criteria.minSubjectPass) {
              result = 'Grace';
            }
          }
        }
      }

      console.log(`Student ID: ${student.student_id}, Total Marks: ${totalMarks}, Result: ${result}`);

      return ExamMarks.create({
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
        result,
        status: 'Draft',
        is_deleted: false,
        is_disabled: false,
        metadata
      });
    }));

    res.status(201).json({
      message: 'Marks created successfully',
      data: operations
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateMarks = async (req, res) => {
  try {
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const { examcategory, branch, year, division, subject, subject_code, students } = req.body;

    if (!examcategory || !branch || !year || !division || !subject || !subject_code || !students || !Array.isArray(students)) {
      throw new Error('Missing or invalid required fields');
    }

    const subjectCriteria = await ExamMinMax.find({
      examCategory: examcategory,
      subject: subject,
      is_deleted: false
    }).lean();

    const operations = await Promise.all(students.map(async (student) => {
      if (!student.student_id || !student.changedFields) {
        throw new Error('Missing student_id or changedFields');
      }

      const existingMark = await ExamMarks.findOne({
        examcategory,
        branch,
        year,
        division,
        subject,
        student_id: student.student_id,
        is_deleted: false
      });

      const marksData = {
        theory: {
          marks: student.theory?.marks || existingMark?.theory?.marks || 0,
          isAbsent: student.theory?.isAbsent || existingMark?.theory?.isAbsent || false
        },
        practical: {
          marks: student.practical?.marks || existingMark?.practical?.marks || 0,
          isAbsent: student.practical?.isAbsent || existingMark?.practical?.isAbsent || false
        },
        assignment: {
          marks: student.assignment?.marks || existingMark?.assignment?.marks || 0,
          isAbsent: student.assignment?.isAbsent || existingMark?.assignment?.isAbsent || false
        }
      };

      const totalMarks = calculateTotalMarks(marksData);
      let result = 'Fail';

      if (!isStudentAbsent(marksData)) {
        const criteria = subjectCriteria[0];

        if (marksData.theory.marks >= criteria.minTheory && marksData.practical.marks >= criteria.minPractical && marksData.assignment.marks >= criteria.minAssignment) {
          if (totalMarks >= criteria.minSubjectPass) {
            result = 'Pass';
          } else {
            const graceMarks = calculateGraceMarks(marksData, criteria);
            if (totalMarks + graceMarks >= criteria.minSubjectPass) {
              result = 'Grace';
            }
          }
        }
      }

      console.log(`Student ID: ${student.student_id}, Total Marks: ${totalMarks}, Result: ${result}`);

      const updateFields = {
        ...marksData,
        total_marks: totalMarks,
        result,
        status: 'Draft',
        'metadata.last_updated': createMetadataObject(user_id, ip, browser_name),
        subject_code // Add subject_code to updateFields
      };

      if (!existingMark) {
        return ExamMarks.create({
          examcategory,
          branch,
          year,
          division,
          subject,
          student_id: student.student_id,
          ...updateFields,
          status: 'Draft',
          is_deleted: false,
          is_disabled: false,
          metadata: {
            created: createMetadataObject(user_id, ip, browser_name)
          }
        });
      }

      // Ensure isAbsent is updated correctly
      updateFields.theory.isAbsent = student.theory?.isAbsent || false;
      updateFields.practical.isAbsent = student.practical?.isAbsent || false;
      updateFields.assignment.isAbsent = student.assignment?.isAbsent || false;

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
    console.error('Error updating marks:', error);
    res.status(400).json({ message: error.message });
  }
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

const formatMarksForFrontend = (marksData) => {
  return {
    theory: marksData.theory?.marks || '-',
    practical: marksData.practical?.marks || '-',
    assignment: marksData.assignment?.marks || '-',
    total: marksData.total_marks || '-',
  };
};

export const getConsolidatedMarks = async (req, res) => {
  try {
    const { branch, year, division, examCategory, student_id } = req.query;

    console.log('getConsolidatedMarks:', { branch, year, division, examCategory, student_id });

    const { role, adminId } = req.admin;
    const studentFilter = role === 'student' ? { _id: adminId } :
      student_id ? { _id: student_id } : {};

    console.log('studentFilter:', studentFilter);

    const studentsQuery = {
      branch_id: branch,
      year_id: year,
      division_id: division,
      is_deleted: false,
      is_disabled: false,
      ...studentFilter
    };

    const students = await Registers.find(studentsQuery)
      .sort({ rollNumber: 1 })
      .lean();
    console.log('students:', students);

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

    const subjectCriteria = await ExamMinMax.find({
      examCategory: examCategory,
      is_deleted: false
    }).lean();

    if (!subjectCriteria || subjectCriteria.length === 0) {
      throw new Error('Exam criteria not found');
    }

    // Inside getConsolidatedMarks function, update the studentsData mapping:
    const studentsData = await Promise.all(students.map(async student => {
      const studentMarks = marks.filter(mark =>
        mark.student_id.toString() === student._id.toString()
      );

      const marksMap = new Map(
        studentMarks.map(mark => [mark.subject._id.toString(), mark])
      );

      const marksObject = {};
      uniqueSubjects.forEach(subject => {
        const mark = marksMap.get(subject._id.toString());
        if (mark) {
          marksObject[subject.subject_code] = formatMarksForFrontend(mark);
        } else {
          marksObject[subject.subject_code] = formatMarksForFrontend({});
        }
      });

      // Get evaluation results
      const evaluationResult = await evaluateStudentResult(studentMarks, subjectCriteria);

      const totalMarks = Object.values(marksObject).reduce((sum, mark) =>
        sum + (parseFloat(mark.total) || 0), 0
      );

      return {
        rollNumber: student.rollNumber,
        studentName: `${student.firstName} ${student.surName}`.trim(),
        fatherName: student.fatherName,
        motherName: student.motherName,
        universityRollNumber: student.universityRollNumber,
        marks: marksObject,
        totalMarks,
        result: evaluationResult.result,
        percentage: evaluationResult.percentage,
        class: evaluationResult.class
      };
    }));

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