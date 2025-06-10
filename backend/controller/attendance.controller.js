import mongoose from 'mongoose';
import Registers from '../models/Registers.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';

import Allocation from '../models/Allocation.model.js';
import Subject from '../models/Subject.model.js';
import ConductedClass from '../models/ConductedClass.model.js';
import Absent from '../models/Absent.model.js';

export const getAllocationsBySearchCriteria = async (req, res) => {
    try {
        const { branch_id, year_id, division_id, date, register_ids } = req.query;
        const { adminId, role } = req.admin;

        const query = {
            is_deleted: false,
        };

        // For faculty, always enforce their ID and today's date
        if (role === 'faculty') {
            query.register_ids = adminId;
            
            if (!date) {
                return res.status(400).json({ message: 'Date is required for faculty' });
            }
        } else {
            // For admin, use provided filters
            if (branch_id) query.branch_id = new mongoose.Types.ObjectId(branch_id);
            if (year_id) query.year_id = new mongoose.Types.ObjectId(year_id);
            if (division_id) query.division_id = new mongoose.Types.ObjectId(division_id);
            if (register_ids) query.register_ids = register_ids;
        }

        if (date) {
            const queryDate = new Date(date);
            const dayName = queryDate.toLocaleString('en-us', { weekday: 'long' });

            const conductedClassesQuery = {
                date: {
                    $gte: new Date(queryDate.setHours(0, 0, 0, 0)),
                    $lte: new Date(queryDate.setHours(23, 59, 59, 999))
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
            .populate('register_ids', 'firstName surName fullName email'); // Updated population

        // Process allocations to include faculty name
        const processedAllocations = allocations.map(allocation => {
            const doc = allocation.toObject();
            if (doc.register_ids) {
                doc.faculty_name = doc.register_ids.fullName ||
                    `${doc.register_ids.firstName} ${doc.register_ids.surName}` ||
                    doc.register_ids.email;
            }
            return doc;
        });

        res.json(processedAllocations);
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

        const enrollments = await SubjectEnrollment.find({
            branch_id,
            year_id,
            division_id,
            subject_id,
            is_deleted: false,
            ...(batch_id ? { batch_id } : {})
        }).select('student_id');

        const studentIds = enrollments.map(e => e.student_id);

        const students = await Registers.find({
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
        const { role, adminId } = req.admin;

        // If user is student, only allow their own data
        if (role === 'student') {
            return res.status(403).json({
                message: 'Students can only view their own attendance report'
            });
        }

        // Get all students in the class
        const students = await Registers.find({
            branch_id,
            year_id,
            division_id,
            is_deleted: false
        })
        .sort({ rollNumber: 1 })
        .select('rollNumber firstName surName fullName')
        .lean();

        // Get enrollments for all students
        const studentEnrollments = await SubjectEnrollment.find({
            branch_id: new mongoose.Types.ObjectId(branch_id),
            year_id: new mongoose.Types.ObjectId(year_id),
            division_id: new mongoose.Types.ObjectId(division_id),
            student_id: { $in: students.map(s => s._id) },
            is_deleted: false
        }).populate('subject_id').lean();

        // Create enrollment map for quick lookup
        const enrollmentMap = {};
        studentEnrollments.forEach(enrollment => {
            if (!enrollmentMap[enrollment.student_id]) {
                enrollmentMap[enrollment.student_id] = new Set();
            }
            enrollmentMap[enrollment.student_id].add(enrollment.subject_id._id.toString());
        });

        // For faculty, only show their allocations
        let facultyCondition = {};
        if (role === 'faculty') {
            facultyCondition = {
                faculty_id: new mongoose.Types.ObjectId(adminId)
            };

            const facultySubjects = await ConductedClass.distinct('subject_id', {
                ...facultyCondition,
                branch_id: new mongoose.Types.ObjectId(branch_id),
                year_id: new mongoose.Types.ObjectId(year_id),
                division_id: new mongoose.Types.ObjectId(division_id),
                is_deleted: false
            });

            // Filter enrollments to only include faculty's subjects
            const filteredEnrollments = studentEnrollments.filter(enrollment =>
                facultySubjects.some(subjectId =>
                    subjectId.toString() === enrollment.subject_id._id.toString()
                )
            );

            studentEnrollments.length = 0;
            studentEnrollments.push(...filteredEnrollments);
        }

        const enrolledSubjectIds = [...new Set(studentEnrollments.map(e =>
            e.subject_id._id.toString()
        ))];

        const subjects = await Subject.find({
            _id: { $in: enrolledSubjectIds },
            is_deleted: false
        }).sort({
            part: 1,
            subject_code: 1
        }).lean();

        const groupedSubjects = {
            A: subjects.filter(s => !s.part || s.part.toUpperCase() === 'A'),
            B: subjects.filter(s => s.part && s.part.toUpperCase() === 'B')
        };

        // Update conductedClasses aggregation to separate theory and practical classes
        const conductedClasses = await ConductedClass.aggregate([{
            $match: {
                date: {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                },
                branch_id: new mongoose.Types.ObjectId(branch_id),
                year_id: new mongoose.Types.ObjectId(year_id),
                division_id: new mongoose.Types.ObjectId(division_id),
                subject_id: { $in: subjects.map(s => s._id) },
                ...facultyCondition,
                is_deleted: false
            }
        },
        {
            $group: {
                _id: {
                    subject_id: '$subject_id',
                    category: '$category'
                },
                totalClasses: { $sum: 1 }
            }
        }]);

        const classCountsBySubject = {};
        conductedClasses.forEach(cc => {
            const subjectId = cc._id.subject_id.toString();
            if (!classCountsBySubject[subjectId]) {
                classCountsBySubject[subjectId] = {
                    theory: 0,
                    practical: 0,
                    total: 0
                };
            }
            if (cc._id.category === 'Theory') {
                classCountsBySubject[subjectId].theory = cc.totalClasses;
            } else if (cc._id.category === 'Practical') {
                classCountsBySubject[subjectId].practical = cc.totalClasses;
            }
            classCountsBySubject[subjectId].total += cc.totalClasses;
        });

        // Get absences
        const absences = await Absent.find({
            date: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            },
            branch_id,
            year_id,
            division_id,
            subject_id: { $in: subjects.map(s => s._id) },
            is_deleted: false
        }).lean();

        const attendanceData = students.map(student => {
            const subjectAttendance = {};
            let totalPercentageSum = 0;
            let subjectCount = 0;

            subjects.forEach(subject => {
                // Skip if student is not enrolled in this subject
                if (!enrollmentMap[student._id] || !enrollmentMap[student._id].has(subject._id.toString())) {
                    return;
                }

                const totalTheoryClasses = classCountsBySubject[subject._id.toString()]?.theory || 0;
                const totalPracticalClasses = classCountsBySubject[subject._id.toString()]?.practical || 0;
                const totalClasses = totalTheoryClasses + totalPracticalClasses;

                const theoryAbsences = absences.filter(abs =>
                    abs.student_id.toString() === student._id.toString() &&
                    abs.subject_id.toString() === subject._id.toString() &&
                    abs.category === 'Theory'
                ).length;

                const practicalAbsences = absences.filter(abs =>
                    abs.student_id.toString() === student._id.toString() &&
                    abs.subject_id.toString() === subject._id.toString() &&
                    abs.category === 'Practical'
                ).length;

                const theoryPresent = totalTheoryClasses - theoryAbsences;
                const practicalPresent = totalPracticalClasses - practicalAbsences;
                const totalPresent = theoryPresent + practicalPresent;

                const percentage = totalClasses === 0 ? 0 :
                    Math.round((totalPresent / totalClasses) * 100);

                if (totalClasses > 0) {
                    totalPercentageSum += percentage;
                    subjectCount++;
                }

                subjectAttendance[subject.name] = {
                    theory: {
                        present: theoryPresent,
                        total: totalTheoryClasses
                    },
                    practical: {
                        present: practicalPresent,
                        total: totalPracticalClasses
                    },
                    total: {
                        present: totalPresent,
                        total: totalClasses,
                        percentage
                    }
                };
            });

            const overallPercentage = subjectCount > 0 ? Math.round(totalPercentageSum / subjectCount) : 0;

            return {
                rollNumber: student.rollNumber,
                fullName: student.fullName || `${student.firstName} ${student.surName}`,
                subjects: subjectAttendance,
                overallPercentage
            };
        });

        res.json({
            subjects: groupedSubjects,
            totalClasses: classCountsBySubject,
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
        const { startDate, endDate, branch_id, year_id, division_id } = req.query;
        let { student_id } = req.query;
        const { role, adminId } = req.admin;

        if (role === 'student') {
            student_id = adminId;
        }

        const student = await Registers.findOne({
            _id: student_id,
            branch_id,
            year_id,
            division_id,
            is_deleted: false
        });

        if (!student) {
            return res.status(404).json({
                message: 'Student not found or does not belong to specified class'
            });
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

        const conductedClasses = await ConductedClass.aggregate([{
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
                _id: {
                    subject_id: '$subject_id',
                    category: '$category'
                },
                totalClasses: { $sum: 1 }
            }
        }]);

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
        const studentDetails = await Registers.findById(student_id)
            .select('rollNumber firstName surName fullName')
            .lean();

        if (!studentDetails) {
            return res.status(404).json({ message: 'Student not found' });
        }

        const studentSubjects = {};
        let totalPercentageSum = 0;
        let subjectCount = 0;
        Array.from(subjectMap.values()).forEach(subject => {
            const theoryClasses = conductedClasses.find(cc =>
                cc._id.subject_id.toString() === subject._id.toString() &&
                cc._id.category === 'Theory'
            )?.totalClasses || 0;

            const practicalClasses = conductedClasses.find(cc =>
                cc._id.subject_id.toString() === subject._id.toString() &&
                cc._id.category === 'Practical'
            )?.totalClasses || 0;

            const totalClasses = theoryClasses + practicalClasses;

            const theoryAbsences = absences.filter(abs =>
                abs.subject_id.toString() === subject._id.toString() &&
                abs.category === 'Theory'
            ).length;

            const practicalAbsences = absences.filter(abs =>
                abs.subject_id.toString() === subject._id.toString() &&
                abs.category === 'Practical'
            ).length;

            const theoryPresent = theoryClasses - theoryAbsences;
            const practicalPresent = practicalClasses - practicalAbsences;
            const totalPresent = theoryPresent + practicalPresent;

            const theoryPercentage = theoryClasses === 0 ? 0 :
                Math.round((theoryPresent / theoryClasses) * 100);
            const practicalPercentage = practicalClasses === 0 ? 0 :
                Math.round((practicalPresent / practicalClasses) * 100);
            const totalPercentage = totalClasses === 0 ? 0 :
                Math.round((totalPresent / totalClasses) * 100);

            if (totalClasses > 0) {
                totalPercentageSum += totalPercentage;
                subjectCount++;
            }

            studentSubjects[subject.name] = {
                total: totalClasses,
                present: totalPresent,
                percentage: totalPercentage
            };
        });

        const overallPercentage = subjectCount > 0 ? Math.round(totalPercentageSum / subjectCount) : 0;

        const response = {
            subjects,
            totalClasses: Object.fromEntries(
                conductedClasses.map(cc => [cc._id.subject_id, cc.totalClasses])
            ),
            students: [{
                rollNumber: studentDetails.rollNumber,
                fullName: studentDetails.fullName || `${studentDetails.firstName} ${studentDetails.surName}`,
                subjects: studentSubjects,
                overallPercentage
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


export const getStudentProfile = async (req, res) => {
    try {
        console.log('Fetching profile for user:', req.admin.adminId);

        // First check if user exists without population
        const userExists = await Registers.findById(req.admin.adminId)
            .select('_id')
            .lean();

        if (!userExists) {
            console.log('User not found with ID:', req.admin.adminId);
            return res.status(404).json({ message: 'User not found' });
        }

        // Then fetch full user details with population
        const user = await Registers.findOne({
            _id: req.admin.adminId,
            is_deleted: false,
            is_disabled: false
        })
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

        if (!user) {
            console.log('User found but may be deleted or disabled:', req.admin.adminId);
            return res.status(404).json({ message: 'User not found or inactive' });
        }

        console.log('User found:', {
            id: user._id,
            designation: user.designation_id?.name,
            branch: user.branch_id?.name
        });

        // For students, fetch their subject enrollments
        if (user.designation_id?.name?.toLowerCase() === 'student') {
            const enrollments = await SubjectEnrollment.find({
                student_id: req.admin.adminId,
                is_deleted: false
            })
                .populate('subject_id', 'name')
                .lean();

            const subjects = {
                main: enrollments
                    .filter(e => e.subject_type === 'main')
                    .map(e => ({
                        subject_id: e.subject_id._id,
                        subject_name: e.subject_id.name
                    })),
                elective: enrollments
                    .filter(e => e.subject_type === 'elective')
                    .map(e => ({
                        subject_id: e.subject_id._id,
                        subject_name: e.subject_id.name
                    }))
            };

            const userData = user.toObject();
            userData.subjects = subjects;
            return res.json(userData);
        }

        // For non-students, just return user data
        res.json(user);
    } catch (error) {
        console.error('Error fetching user profile:', {
            error: error.message,
            userId: req.admin?.adminId,
            stack: error.stack
        });
        res.status(500).json({
            message: 'Error fetching user details',
            error: error.message
        });
    }
};
