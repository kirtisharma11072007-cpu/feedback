import ExamMarks from '../models/ExamMarks.model.js';
import Allocation from '../models/Allocation.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import mongoose from 'mongoose';
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';
import Registers from '../models/Registers.model.js';
import ExamMinMax from '../models/ExamMinMax.model.js';
import ExamCategory from '../models/ExamCategory.model.js';

const isStudentAbsent = (marksData) => {
  const theoryAbsent = marksData.theory?.isAbsent || false;
  const practicalAbsent = marksData.practical?.isAbsent || false;
  const assignmentAbsent = marksData.assignment?.isAbsent || false;

  return theoryAbsent && practicalAbsent && assignmentAbsent;
};

const calculateTotalMarks = (marksData) => {
  const theoryMarks = parseFloat(marksData.theory?.marks || 0);
  const practicalMarks = parseFloat(marksData.practical?.marks || 0);
  const assignmentMarks = parseFloat(marksData.assignment?.marks || 0);
  return theoryMarks + practicalMarks + assignmentMarks;
};

const areAllComponentsPassed = (marksData, criteria) => {
  const theoryPassed = marksData.theory?.isAbsent ? true :
    (parseFloat(marksData.theory?.marks || 0) >= criteria.minTheory);
  const practicalPassed = marksData.practical?.isAbsent ? true :
    (parseFloat(marksData.practical?.marks || 0) >= criteria.minPractical);
  const assignmentPassed = marksData.assignment?.isAbsent ? true :
    (parseFloat(marksData.assignment?.marks || 0) >= criteria.minAssignment);

  return theoryPassed && practicalPassed && assignmentPassed;
};

const evaluateGraceMarksEligibility = (marksData, criteria) => {
  const maxTheory = criteria.maxTheory || 0;
  const maxPractical = criteria.maxPractical || 0;
  const maxAssignment = criteria.maxAssignment || 0;
  const maxTotal = maxTheory + maxPractical + maxAssignment;

  const graceMarksAmount = maxTotal * 0.05;
  const totalMarks = calculateTotalMarks(marksData);
  const isAbsent = isStudentAbsent(marksData);
  const componentsAllPassed = areAllComponentsPassed(marksData, criteria);

  const currentlyFailing = totalMarks < criteria.minSubjectPass;
  const canPassWithGrace = totalMarks + graceMarksAmount >= criteria.minSubjectPass;

  const isEligibleForGrace = !isAbsent && componentsAllPassed && currentlyFailing && canPassWithGrace;

  return {
    graceMarksAmount,
    isEligibleForGrace,
    currentTotal: totalMarks,
    requiredPassingTotal: criteria.minSubjectPass,
    deficit: criteria.minSubjectPass - totalMarks,
    afterGraceTotal: totalMarks + graceMarksAmount
  };
};

const determineResult = (marksData, totalMarks, criteria) => {
  // 1. First check for complete absence
  if (isStudentAbsent(marksData)) {
    return 'Absent';
  }

  // 2. Check if student meets minimum pass criteria
  const isComponentsPassed = areAllComponentsPassed(marksData, criteria);
  const isTotalPassed = totalMarks >= criteria.minSubjectPass;

  // If both components and total are passed, it's a clear pass
  if (isComponentsPassed && isTotalPassed) {
    return 'Pass';
  }

  // 3. Check for grace mark eligibility
  const { isEligibleForGrace } = evaluateGraceMarksEligibility(marksData, criteria);

  // If all individual components are passed and student is eligible for grace
  if (isComponentsPassed && isEligibleForGrace) {
    return 'Grace';
  }

  // 4. If none of the above conditions are met, it's a fail
  return 'Fail';
};

const buildSubjectCriteriaMap = (criteria = []) => {
  const criteriaMap = {};
  criteria.forEach(criterion => {
    if (criterion.subject?.subject_code) {
      criteriaMap[criterion.subject.subject_code] = criterion;
    }
  });
  return criteriaMap;
};

const categorizeSubjectsByPart = (marksData = []) => {
  const subjectsByPart = { A: [], B: [] };

  marksData.forEach(mark => {
    const part = mark.subject?.part === 'B' ? 'B' : 'A';
    if (!subjectsByPart[part].some(s => s.subject_code === mark.subject.subject_code)) {
      subjectsByPart[part].push({
        subject: mark.subject,
        subject_code: mark.subject.subject_code
      });
    }
  });

  return subjectsByPart;
};

const evaluateStudentResult = async (marksData, criteria) => {
  if (!marksData || marksData.length === 0 || !criteria || criteria.length === 0) {
    return {
      result: 'Fail',
      percentage: '0.00',
      class: 'FAIL'
    };
  }

  let failCount = 0;
  let isAbsent = false;
  let partATotal = 0;
  let partBTotal = 0;
  let totalMarks = 0;
  let maxMarks = 0;

  const graceSubjects = { A: [], B: [] };

  const subjectCriteriaMap = await buildSubjectCriteriaMap(
    await ExamMinMax.find({
      examCategory: criteria[0]?.examCategory,
      is_deleted: false
    }).populate('subject', 'subject_code part').lean()
  );

  const subjectsByPart = categorizeSubjectsByPart(marksData);

  const partPassingRequirements = {
    A: subjectsByPart.A.reduce((sum, subject) => {
      const criterion = subjectCriteriaMap[subject.subject_code];
      return sum + (criterion ? criterion.minSubjectPass : 0);
    }, 0),
    B: subjectsByPart.B.reduce((sum, subject) => {
      const criterion = subjectCriteriaMap[subject.subject_code];
      return sum + (criterion ? criterion.minSubjectPass : 0);
    }, 0)
  };

  for (const mark of marksData) {
    const part = mark.subject?.part === 'B' ? 'B' : 'A';

    const subjectCriteria = subjectCriteriaMap[mark.subject?.subject_code];
    if (!subjectCriteria) continue;

    maxMarks += subjectCriteria.maxSubject || 100;

    const subjectTotal = mark.total_marks || 0;

    if (part === 'A') {
      partATotal += subjectTotal;
    } else {
      partBTotal += subjectTotal;
    }

    totalMarks += subjectTotal;

    switch (mark.result) {
      case 'Absent':
        isAbsent = true;
        break;

      case 'Fail':
        failCount++;
        break;

      case 'Grace':
        graceSubjects[part].push({
          markId: mark._id,
          subjectId: mark.subject._id,
          subject_code: mark.subject.subject_code,
          currentTotal: subjectTotal,
          maxSubject: subjectCriteria.maxSubject
        });
        break;

      case 'Pass':
        break;

      default:
        if (subjectTotal < subjectCriteria.minSubjectPass) {
          failCount++;
        }
    }
  }

  const percentage = maxMarks > 0 ? ((totalMarks / maxMarks) * 100) : 0;

  if (isAbsent) {
    return {
      result: 'Absent',
      percentage: percentage.toFixed(2),
      class: 'FAIL'
    };
  }

  if (failCount > 0) {
    return {
      result: 'Fail',
      percentage: percentage.toFixed(2),
      class: 'FAIL'
    };
  }

  if (graceSubjects.A.length > 1 || graceSubjects.B.length > 1) {
    return {
      result: 'Fail',
      percentage: percentage.toFixed(2),
      class: 'FAIL'
    };
  }

  const partAFails = partPassingRequirements.A > 0 && partATotal < partPassingRequirements.A;
  const partBFails = partPassingRequirements.B > 0 && partBTotal < partPassingRequirements.B;
  if (partAFails || partBFails) {
    return {
      result: 'Fail',
      percentage: percentage.toFixed(2),
      class: 'FAIL'
    };
  }

  if (graceSubjects.A.length > 0 || graceSubjects.B.length > 0) {
    return {
      result: 'Grace',
      percentage: percentage.toFixed(2),
      class: percentage >= 60 ? 'FIRST CLASS' : percentage >= 50 ? 'SECOND CLASS' : 'PASS'
    };
  }

  let classObtained;
  if (percentage >= 85) {
    classObtained = 'DISTINCTION';
  } else if (percentage >= 60) {
    classObtained = 'FIRST CLASS';
  } else if (percentage >= 50) {
    classObtained = 'SECOND CLASS';
  } else if (percentage >= 35) {
    classObtained = 'PASS';
  } else {
    classObtained = 'FAIL';
  }

  return {
    result: classObtained === 'FAIL' ? 'Fail' : 'Pass',
    percentage: percentage.toFixed(2),
    class: classObtained
  };
};

const formatMarksForFrontend = (mark = {}, criteria = {}) => {
  const formattedMarks = {
    theory: mark.theory?.isAbsent ? 'AB' : (mark.theory?.marks || '-'),
    practical: mark.practical?.isAbsent ? 'AB' : (mark.practical?.marks || '-'),
    assignment: mark.assignment?.isAbsent ? 'AB' : (mark.assignment?.marks || '-'),
    total: mark.total_marks || '-',
    isAbsent: false
  };

  if (criteria) {
    formattedMarks.theoryFailed = !mark.theory?.isAbsent && mark.theory?.marks < criteria.minTheory;
    formattedMarks.practicalFailed = !mark.practical?.isAbsent && mark.practical?.marks < criteria.minPractical;
    formattedMarks.assignmentFailed = !mark.assignment?.isAbsent && mark.assignment?.marks < criteria.minAssignment;
    formattedMarks.totalFailed = mark.total_marks < criteria.minSubjectPass;
  }

  return formattedMarks;
};

export {
  evaluateStudentResult,
  determineResult,
  calculateTotalMarks,
  evaluateGraceMarksEligibility,
  areAllComponentsPassed,
  isStudentAbsent,
  formatMarksForFrontend,
  buildSubjectCriteriaMap,
  categorizeSubjectsByPart
};

export const getSubjectMarksForDisplay = async (req, res) => {
  try {
    const { examcategory, branch, year, division, subject } = req.query;

    const examCategoryDetails = await ExamCategory.findById(examcategory);
    const isSupplementary = examCategoryDetails?.category?.toLowerCase().includes('supplementary');

    let enrolledStudents;
    if (isSupplementary) {
      enrolledStudents = await SubjectEnrollment.find({
        subject_id: subject,
        branch_id: branch,
        year_id: year,
        is_deleted: false
      }).populate('student_id', 'firstName surName rollNumber').lean();
    } else {
      if (!division) {
        return res.status(400).json({ message: 'Division is required for non-supplementary exams' });
      }
      enrolledStudents = await SubjectEnrollment.find({
        subject_id: subject,
        branch_id: branch,
        year_id: year,
        division_id: division,
        is_deleted: false
      }).populate('student_id', 'firstName surName rollNumber').lean();
    }

    const existingMarks = await ExamMarks.find({
      examcategory,
      branch,
      year,
      subject,
      is_deleted: false
    }).lean();

    const marksMap = new Map(
      existingMarks.map(mark => [mark.student_id.toString(), mark])
    );

    const response = enrolledStudents.map(enrollment => {
      const studentId = enrollment.student_id._id.toString();
      const existingMark = marksMap.get(studentId);

      return {
        student_id: {
          _id: enrollment.student_id._id,
          firstName: enrollment.student_id.firstName,
          surName: enrollment.student_id.surName,
          rollNumber: enrollment.student_id.rollNumber
        },
        theory: existingMark?.theory,
        practical: existingMark?.practical,
        assignment: existingMark?.assignment,
        total_marks: existingMark?.total_marks,
        result: existingMark?.result || 'Fail'
      };
    });

    response.sort((a, b) => a.student_id.rollNumber - b.student_id.rollNumber);

    res.json(response);
  } catch (error) {
    console.error('Error fetching marks by subject:', error);
    res.status(500).json({
      message: 'Error fetching marks',
      error: error.message
    });
  }
};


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

    if (!subjectCriteria || subjectCriteria.length === 0) {
      throw new Error('No exam criteria found for this subject');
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
      const criteria = subjectCriteria[0];
      const result = determineResult(marksData, totalMarks, criteria);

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

    if (!subjectCriteria || subjectCriteria.length === 0) {
      throw new Error('No exam criteria found for this subject');
    }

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

      // Build the updated marks data considering both new values and existing values
      const marksData = {
        theory: {
          marks: student.theory?.isAbsent ? 0 : (student.theory?.marks ?? existingMark?.theory?.marks ?? 0),
          isAbsent: student.theory?.isAbsent ?? existingMark?.theory?.isAbsent ?? false
        },
        practical: {
          marks: student.practical?.isAbsent ? 0 : (student.practical?.marks ?? existingMark?.practical?.marks ?? 0),
          isAbsent: student.practical?.isAbsent ?? existingMark?.practical?.isAbsent ?? false
        },
        assignment: {
          marks: student.assignment?.isAbsent ? 0 : (student.assignment?.marks ?? existingMark?.assignment?.marks ?? 0),
          isAbsent: student.assignment?.isAbsent ?? existingMark?.assignment?.isAbsent ?? false
        }
      };

      const totalMarks = calculateTotalMarks(marksData);
      const criteria = subjectCriteria[0];
      const result = determineResult(marksData, totalMarks, criteria);

      const updateFields = {
        ...marksData,
        total_marks: totalMarks,
        result,
        status: 'Draft',
        'metadata.last_updated': createMetadataObject(user_id, ip, browser_name),
        subject_code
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
    console.log('Starting getSubjectsWithFaculty with query params:', req.query);
    const branch = req.query.branch || req.query.branch_id;
    const year = req.query.year || req.query.year_id;
    const division = req.query.division || req.query.division_id;
    const examCategory = req.query.examcategory || req.query.exam_category;

    console.log('Parsed parameters:', { branch, year, division, examCategory });

    if (!branch || !year || !examCategory) {
      console.log('Missing required parameters:', { branch, year, examCategory });
      return res.status(400).json({
        message: 'Missing required parameters'
      });
    }

    const examCategoryDetails = await ExamCategory.findById(examCategory);
    console.log('Exam category details:', examCategoryDetails);

    const isSupplementary = examCategoryDetails?.category?.toLowerCase().includes('supplementary');
    console.log('Is supplementary exam:', isSupplementary);

    if (isSupplementary) {
      try {
        const mockReq = {
          query: {
            examcategory: examCategory,
            branch,
            year
          }
        };
        const supplementaryData = await getSupplementarySubjectsAndStudents(mockReq);
        return res.json(supplementaryData.subjects.map(subject => ({
          _id: subject._id,
          name: subject.name,
          subject_code: subject.subject_code,
          category: subject.category,
          facultyNames: subject.facultyNames,
          facultyIds: subject.facultyIds,
          hasMarks: subject.hasMarks
        })));
      } catch (error) {
        console.error('Error fetching supplementary data:', error);
        return res.status(400).json({
          message: 'Error fetching supplementary data',
          error: error.message
        });
      }
    }

    const enrollmentQuery = {
      branch_id: branch,
      year_id: year,
      is_deleted: false
    };

    if (division) {
      enrollmentQuery.division_id = division;
    }

    if (req.admin?.role === 'faculty') {
      console.log('Fetching faculty allocations for admin ID:', req.admin.adminId);
      const facultyAllocations = await Allocation.find({
        register_ids: req.admin.adminId,
        branch_id: branch,
        year_id: year,
        ...(division ? { division_id: division } : {}),
        is_deleted: false
      }).distinct('subject_id');

      if (!facultyAllocations.length) {
        console.log('No faculty allocations found');
        return res.json([]);
      }

      enrollmentQuery.subject_id = { $in: facultyAllocations };
    }

    let enrollments = await SubjectEnrollment.find(enrollmentQuery)
      .populate({
        path: 'subject_id',
        select: 'name subject_code category'
      })
      .lean();

    console.log('Found enrollments:', enrollments.length);

    const subjectMap = new Map();

    await Promise.all(
      enrollments.map(async (enrollment) => {
        const subjectId = enrollment.subject_id._id.toString();
        if (subjectMap.has(subjectId)) return;

        const allocations = await Allocation.find({
          subject_id: enrollment.subject_id._id,
          branch_id: branch,
          year_id: year,
          ...(division ? { division_id: division } : {}),
          is_deleted: false
        })
          .populate({
            path: 'register_ids',
            select: 'firstName surName',
            match: { is_deleted: false }
          })
          .lean();

        const { facultyNames, facultyIds } = allocations.reduce((acc, allocation) => {
          if (allocation.register_ids) {
            const facultyList = Array.isArray(allocation.register_ids)
              ? allocation.register_ids
              : [allocation.register_ids];

            facultyList.forEach(faculty => {
              if (faculty?.firstName && faculty?.surName) {
                const fullName = `${faculty.firstName} ${faculty.surName}`.trim();
                if (!acc.facultyNames.includes(fullName)) {
                  acc.facultyNames.push(fullName);
                }
                if (faculty._id) {
                  acc.facultyIds.push(new mongoose.Types.ObjectId(faculty._id));
                }
              }
            });
          }
          return acc;
        }, { facultyNames: [], facultyIds: [] });

        const hasMarks = await ExamMarks.exists({
          subject: enrollment.subject_id._id,
          branch,
          year,
          ...(division ? { division } : {}),
          examcategory: examCategory,
          is_deleted: false
        });

        subjectMap.set(subjectId, {
          _id: enrollment.subject_id._id,
          name: enrollment.subject_id.name,
          subject_code: enrollment.subject_id.subject_code || '',
          category: enrollment.subject_id.category,
          facultyNames: facultyNames.length > 0 ? facultyNames.join(', ') : 'Not Assigned',
          facultyIds,
          hasMarks: !!hasMarks
        });
      })
    );

    const subjectsWithFaculty = Array.from(subjectMap.values());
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

export const getSupplementarySubjectsAndStudents = async (req, res) => {
  try {
    const { examcategory, branch, year } = req.query || {};

    if (!examcategory || !branch || !year) {
      throw new Error('Missing required parameters: examcategory, branch, year');
    }

    const examCategoryDetails = await ExamCategory.findById(examcategory);
    if (!examCategoryDetails?.category?.toLowerCase().includes('supplementary')) {
      throw new Error('Invalid exam category. Must be a supplementary exam.');
    }

    const existingSupplementaryMarks = await ExamMarks.find({
      examcategory,
      branch,
      year,
      is_deleted: false
    }).populate([
      { path: 'subject', select: 'name subject_code category faculty_id' },
      { path: 'student_id', select: 'rollNumber firstName surName' },
    ]);

    const subjectsMap = new Map();
    const studentsMap = new Map();

    for (const mark of existingSupplementaryMarks) {
      if (!mark.student_id || !mark.subject) continue;

      const studentId = mark.student_id._id.toString();
      const subjectId = mark.subject._id.toString();

      if (!subjectsMap.has(subjectId)) {
        const allocation = await Allocation.findOne({
          subject_id: subjectId,
          is_deleted: false
        })
          .populate({
            path: 'register_ids',  // Changed from register_id to register_ids
            select: 'firstName surName',
            match: { is_deleted: false }
          })
          .sort({ updatedAt: -1 });

        const facultyNames = allocation?.register_ids
          ? (Array.isArray(allocation.register_ids)
            ? allocation.register_ids.map(f => `${f.firstName} ${f.surName}`).join(', ')
            : `${allocation.register_ids.firstName} ${allocation.register_ids.surName}`)
          : 'Not Assigned';

        const facultyIds = allocation?.register_ids
          ? (Array.isArray(allocation.register_ids)
            ? allocation.register_ids.map(f => f._id)
            : [allocation.register_ids._id])
          : [];

        subjectsMap.set(subjectId, {
          _id: mark.subject._id,
          name: mark.subject.name,
          subject_code: mark.subject.subject_code,
          category: mark.subject.category,
          hasMarks: true,
          students: new Set(),
          facultyNames,
          facultyIds
        });
      }

      if (!studentsMap.has(studentId)) {
        studentsMap.set(studentId, {
          _id: mark.student_id._id,
          rollNumber: mark.student_id.rollNumber,
          firstName: mark.student_id.firstName,
          surName: mark.student_id.surName,
          subjects: new Set()
        });
      }

      studentsMap.get(studentId).subjects.add(subjectId);
      subjectsMap.get(subjectId).students.add(studentId);
    }

    const subjects = Array.from(subjectsMap.values())
      .map(subject => ({
        ...subject,
        students: Array.from(subject.students)
      }))
      .sort((a, b) => (a.subject_code || '').localeCompare(b.subject_code || ''));

    const students = Array.from(studentsMap.values())
      .map(student => ({
        ...student,
        subjects: Array.from(student.subjects)
      }))
      .sort((a, b) => (a.rollNumber || '').localeCompare(b.rollNumber || ''));

    return {
      subjects,
      students,
      totalSubjects: subjects.length,
      totalStudents: students.length
    };
  } catch (error) {
    console.error('Error getting supplementary data:', error);
    throw error;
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

    console.log('getMarksBySubject params:', {
      examcategory, branch, year, division, subject, student_id
    });

    // Validate input
    if (!examcategory || !branch || !year || !student_id) {
      return res.status(400).json({ message: 'Missing required parameters' });
    }

    const examCategoryDetails = await ExamCategory.findById(examcategory);
    const isSupplementary = examCategoryDetails?.category?.toLowerCase().includes('supplementary');

    let query = {
      examcategory,
      branch,
      year,
      student_id,
      is_deleted: false,
      is_disabled: false
    };

    if (subject) {
      query.subject = subject;
    }

    if (!isSupplementary && division) {
      query.division = division;
    }

    console.log('Final query for marks:', query);

    // Get all marks for this student in this exam category
    const existingMarks = await ExamMarks.find(query)
      .populate('subject', 'name subject_code')
      .populate('student_id', 'firstName surName rollNumber')
      .lean();

    console.log(`Found ${existingMarks.length} marks records`);

    // If no marks found, return empty array instead of placeholder
    if (existingMarks.length === 0) {
      console.log('No marks found with query');
      return res.json([]);
    }

    // Map and format the marks data
    const formattedMarks = existingMarks.map((mark) => {
      return {
        _id: mark._id,
        student_id: {
          _id: mark.student_id._id,
          firstName: mark.student_id.firstName,
          surName: mark.student_id.surName,
          rollNumber: mark.student_id.rollNumber
        },
        subject_id: mark.subject._id,
        subject_name: mark.subject?.name || 'Unknown Subject',
        theory: mark.theory || { marks: '', isAbsent: false },
        practical: mark.practical || { marks: '', isAbsent: false },
        assignment: mark.assignment || { marks: '', isAbsent: false },
        total_marks: mark.total_marks || 0,
        result: mark.result || 'Pending'
      };
    });

    // Sort by subject name
    formattedMarks.sort((a, b) => (a.subject_name || '').localeCompare(b.subject_name || ''));

    console.log(`Returning ${formattedMarks.length} formatted marks records`);
    res.json(formattedMarks);
  } catch (error) {
    console.error('Error fetching marks by subject:', error);
    res.status(500).json({
      message: 'Error fetching marks',
      error: error.message
    });
  }
};

export const getConsolidatedMarks = async (req, res) => {
  try {
    const { branch, year, division, examCategory, student_id } = req.query;

    console.log('getConsolidatedMarks:', { branch, year, division, examCategory, student_id });

    const { role, adminId } = req.admin || {};

    if (!branch || !year || !examCategory) {
      throw new Error('Missing required fields: branch, year, examCategory');
    }

    const examCategoryDetails = await ExamCategory.findById(examCategory);
    const isSupplementary = examCategoryDetails?.category?.toLowerCase().includes('supplementary');

    if (!isSupplementary && !division) {
      throw new Error('Division is required for non-supplementary exams');
    }

    let students;
    if (isSupplementary) {
      const supplementaryStudents = await ExamMarks.find({
        branch,
        year,
        examcategory: examCategory,
        is_deleted: false,
        is_disabled: false,
        ...(student_id ? { student_id } : {}),
        ...(role === 'student' ? { student_id: adminId } : {})
      })
        .distinct('student_id');

      students = await Registers.find({
        _id: { $in: supplementaryStudents },
        is_deleted: false,
        is_disabled: false
      })
        .sort({ rollNumber: 1 })
        .lean();
    } else {
      const studentsQuery = {
        branch_id: branch,
        year_id: year,
        division_id: division,
        is_deleted: false,
        is_disabled: false,
        ...(student_id ? { _id: student_id } : {}),
        ...(role === 'student' ? { _id: adminId } : {})
      };

      students = await Registers.find(studentsQuery)
        .sort({ rollNumber: 1 })
        .lean();
    }

    const subjectCriteria = await ExamMinMax.find({
      examCategory: examCategory,
      is_deleted: false
    }).lean();

    const marksQuery = {
      branch,
      year,
      examcategory: examCategory,
      is_deleted: false,
      is_disabled: false,
      ...(isSupplementary ? {} : { division })
    };

    const marks = await ExamMarks.find(marksQuery)
      .populate('subject', 'name subject_code part')
      .lean();

    const subjectEnrollmentsQuery = {
      branch_id: branch,
      year_id: year,
      is_deleted: false,
      ...(isSupplementary ? {} : { division_id: division })
    };

    const subjectEnrollments = await SubjectEnrollment.find(subjectEnrollmentsQuery)
      .populate('subject_id', 'name subject_code part')
      .lean();

    const processedSubjects = {
      A: [],
      B: []
    };

    const uniqueSubjects = new Map();

    if (isSupplementary) {
      marks.forEach(mark => {
        if (mark.subject && !uniqueSubjects.has(mark.subject._id.toString())) {
          const subject = {
            _id: mark.subject._id,
            subject_code: mark.subject.subject_code,
            name: mark.subject.name,
            part: (mark.subject.part || 'A').toUpperCase()
          };
          uniqueSubjects.set(subject._id.toString(), subject);
          processedSubjects[subject.part].push(subject);
        }
      });
    } else {
      subjectEnrollments.forEach(enrollment => {
        if (enrollment.subject_id && !uniqueSubjects.has(enrollment.subject_id._id.toString())) {
          const subject = {
            _id: enrollment.subject_id._id,
            subject_code: enrollment.subject_id.subject_code,
            name: enrollment.subject_id.name,
            part: (enrollment.subject_id.part || 'A').toUpperCase()
          };
          uniqueSubjects.set(subject._id.toString(), subject);
          processedSubjects[subject.part].push(subject);
        }
      });
    }

    processedSubjects.A.sort((a, b) => a.subject_code.localeCompare(b.subject_code));
    processedSubjects.B.sort((a, b) => a.subject_code.localeCompare(b.subject_code));

    const criteriaByCourse = subjectCriteria.reduce((acc, criterion) => {
      acc[criterion.subject_code] = criterion;
      return acc;
    }, {});

    const studentsData = await Promise.all(students.map(async student => {
      const studentMarks = marks.filter(mark =>
        mark.student_id.toString() === student._id.toString()
      );

      const marksMap = new Map(
        studentMarks.map(mark => [
          mark.subject._id.toString(),
          {
            ...mark,
            criteria: criteriaByCourse[mark.subject_code]
          }
        ])
      );

      const marksObject = {};
      let partATotal = 0;
      let partBTotal = 0;

      uniqueSubjects.forEach(subject => {
        const markWithCriteria = marksMap.get(subject._id.toString());
        const formattedMarks = formatMarksForFrontend(
          markWithCriteria,
          markWithCriteria?.criteria || {}
        );
        marksObject[subject.subject_code] = formattedMarks;

        if (formattedMarks.total !== 'AB' && formattedMarks.total !== '-') {
          if (subject.part === 'A') {
            partATotal += parseFloat(formattedMarks.total);
          } else if (subject.part === 'B') {
            partBTotal += parseFloat(formattedMarks.total);
          }
        }
      });

      const evaluationResult = await evaluateStudentResult(studentMarks, subjectCriteria);

      return {
        rollNumber: student.rollNumber,
        studentName: `${student.firstName} ${student.surName}`.trim(),
        fatherName: student.fatherName,
        motherName: student.motherName,
        universityRollNumber: student.universityRollNumber,
        universityAdditionalNumber: student.universityAdditionalNumber,
        mobileNumber: student.mobileNumber,
        marks: marksObject,
        partATotal,
        partBTotal,
        totalMarks: partATotal + partBTotal,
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

export const getSupplementaryMarks = async (req, res) => {
  try {
    const { examcategory, branch, year } = req.query;

    if (!examcategory || !branch || !year) {
      return res.status(400).json({ message: 'Missing required parameters' });
    }

    const examCategoryDetails = await ExamCategory.findById(examcategory);
    if (!examCategoryDetails?.category?.toLowerCase().includes('supplementary')) {
      return res.status(400).json({ message: 'This endpoint is only for supplementary exams' });
    }

    const marks = await ExamMarks.find({
      examcategory,
      branch,
      year,
      is_deleted: false,
      is_disabled: false
    })
      .populate('examcategory', 'category code')
      .populate('branch', 'name')
      .populate('year', 'name')
      .populate('subject', 'name subject_code category')
      .populate('faculty_ids', 'name')
      .populate('student_id', 'firstName surName rollNumber')
      .sort({ 'student_id.rollNumber': 1 });

    res.json(marks);
  } catch (error) {
    console.error('Error fetching supplementary marks:', error);
    res.status(500).json({ message: error.message });
  }
};

export const registerSupplementary = async (req, res) => {
  try {
    const { studentIds, branch_id, year_id } = req.body;

    if (!studentIds) {
      if (!branch_id || !year_id) {
        throw new Error('Missing branch or year information');
      }

      const [finalExamCategory, supplementaryCategory] = await Promise.all([
        ExamCategory.findOne({ category: /final/i, is_deleted: false }),
        ExamCategory.findOne({ category: /supplementary/i, is_deleted: false })
      ]);

      if (!finalExamCategory || !supplementaryCategory) {
        throw new Error('Required exam categories not found');
      }

      const enrolledStudents = await SubjectEnrollment.find({
        branch_id,
        year_id,
        is_deleted: false
      })
        .populate('student_id')
        .distinct('student_id');

      const finalMarks = await ExamMarks.find({
        student_id: { $in: enrolledStudents },
        examcategory: finalExamCategory._id,
        branch: branch_id,
        year: year_id,
        is_deleted: false
      }).lean();

      const studentStats = finalMarks.reduce((acc, mark) => {
        const studentId = mark.student_id.toString();
        if (!acc[studentId]) {
          acc[studentId] = { failCount: 0, graceCount: 0 };
        }
        if (mark.result === 'Fail') acc[studentId].failCount++;
        if (mark.result === 'Grace') acc[studentId].graceCount++;
        return acc;
      }, {});

      const studentDetails = await Registers.find({
        _id: { $in: enrolledStudents },
        is_deleted: false
      }).lean();

      const studentsData = studentDetails.map(student => ({

        _id: student._id,
        rollNumber: student.rollNumber,
        fullName: `${student.firstName} ${student.surName}`.trim(),
        universityRollNumber: student.universityRollNumber,
        division: student.division,
        failCount: studentStats[student._id.toString()]?.failCount || 0,
        graceCount: studentStats[student._id.toString()]?.graceCount || 0
      })).sort((a, b) => a.rollNumber - b.rollNumber);

      return res.json({
        students: studentsData,
        total: studentsData.length
      });
    }

    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      throw new Error('No students selected for registration');
    }

    const [finalExamCategory, supplementaryCategory] = await Promise.all([
      ExamCategory.findOne({ category: /final/i, is_deleted: false }),
      ExamCategory.findOne({ category: /supplementary/i, is_deleted: false })
    ]);

    if (!finalExamCategory || !supplementaryCategory) {
      throw new Error('Required exam categories not found');
    }

    const [enrollments, finalMarks] = await Promise.all([
      SubjectEnrollment.find({
        student_id: { $in: studentIds },
        branch_id,
        year_id,
        is_deleted: false
      }).populate('subject_id').lean(),

      ExamMarks.find({
        student_id: { $in: studentIds },
        examcategory: finalExamCategory._id,
        branch: branch_id,
        year: year_id,
        is_deleted: false
      }).lean()
    ]);

    const studentEnrollments = enrollments.reduce((acc, enrollment) => {
      if (!acc[enrollment.student_id.toString()]) {
        acc[enrollment.student_id.toString()] = [];
      }
      acc[enrollment.student_id.toString()].push(enrollment);
      return acc;
    }, {});

    const studentFinalMarks = finalMarks.reduce((acc, mark) => {
      if (!acc[mark.student_id.toString()]) {
        acc[mark.student_id.toString()] = new Map();
      }
      acc[mark.student_id.toString()].set(mark.subject.toString(), mark);
      return acc;
    }, {});

    const operations = [];

    for (const studentId of studentIds) {
      const studentEnrollment = studentEnrollments[studentId] || [];
      const finalMarksMap = studentFinalMarks[studentId] || new Map();

      for (const enrollment of studentEnrollment) {
        const finalMark = finalMarksMap.get(enrollment.subject_id._id.toString());
        const isRepeater = finalMark && ['Fail', 'Grace'].includes(finalMark.result);

        operations.push(ExamMarks.create({
          examcategory: supplementaryCategory._id,
          branch: branch_id,
          year: year_id,
          division: enrollment.division_id,
          subject: enrollment.subject_id._id,
          subject_code: enrollment.subject_id.subject_code,
          faculty_ids: finalMark?.faculty_ids || [],
          student_id: studentId,
          theory: {
            marks: finalMark?.theory?.marks || 0,
            isAbsent: finalMark?.theory?.isAbsent || false
          },
          practical: {
            marks: finalMark?.practical?.marks || 0,
            isAbsent: finalMark?.practical?.isAbsent || false
          },
          assignment: {
            marks: finalMark?.assignment?.marks || 0,
            isAbsent: finalMark?.assignment?.isAbsent || false
          },
          total_marks: finalMark?.total_marks || 0,
          result: finalMark?.result || 'Fail',
          repeater: isRepeater,
          status: 'Draft',
          is_deleted: false,
          is_disabled: false,
          metadata: {
            created: createMetadataObject(user_id, ip, browser_name)
          }
        }));
      }
    }

    await Promise.all(operations);

    res.status(200).json({
      message: 'Students registered for supplementary exam successfully',
      registeredStudents: studentIds
    });
  } catch (error) {
    console.error('Error in registerSupplementary:', error);
    res.status(400).json({ message: error.message });
  }
};