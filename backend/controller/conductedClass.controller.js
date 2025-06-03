import mongoose from 'mongoose';
import ConductedClass from '../models/ConductedClass.model.js';
import Absent from '../models/Absent.model.js';
import Registers from '../models/Registers.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import ScheduledSMS from '../models/ScheduledSMS.js';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';
import { generateAbsenteeMessage } from '../utils/sms.utils.js';
export const createConductedClass = async (req, res) => {
    try {
        const {
            date,
            branch_id,
            year_id,
            division_id,
            subject_id,
            faculty_id,
            batch_id,
            allocation_id,
            category,
            presentStudentIds,
            startTime,
            endTime,
            proctorNotes
        } = req.body;

        const enrolledStudents = await SubjectEnrollment.countDocuments({
            branch_id,
            year_id,
            division_id,
            subject_id,
            ...(batch_id ? { batch_id } : { batch_id: null }),
            is_deleted: false
        });

        const presentCount = presentStudentIds.length;
        const presentPercentage = (presentCount / enrolledStudents) * 100;
        const dayName = new Date(date).toLocaleString('en-us', { weekday: 'long' });

        const now = new Date();
        const metadata = {
            created: {
                datetime: now.toISOString(),
                date: now,
                user_id: req.admin?.adminId || 'system',
                ip: req.ip || 'unknown',
                browser_name: req.headers['user-agent'] || 'unknown'
            }
        };

        const conductedClass = new ConductedClass({
            date: new Date(date),
            day: dayName,
            branch_id,
            year_id,
            division_id,
            subject_id,
            faculty_id,
            batch_id: batch_id || null,
            allocation_id,
            category,
            maxStudents: enrolledStudents,
            presentCount,
            presentPercentage,
            startTime,
            endTime,
            proctorNotes,
            metadata
        });

        await conductedClass.save();

        const allEnrolledStudentIds = await SubjectEnrollment.distinct('student_id', {
            branch_id,
            year_id,
            division_id,
            subject_id,
            ...(batch_id ? { batch_id } : { batch_id: null }),
            is_deleted: false
        });

        const absentStudentIds = allEnrolledStudentIds.filter(
            id => !presentStudentIds.includes(id.toString())
        );

        const absentRecords = absentStudentIds.map(student_id => ({
            date: new Date(date),
            day: dayName,
            branch_id,
            year_id,
            division_id,
            subject_id,
            faculty_id,
            batch_id: batch_id || null,
            allocation_id,
            conducted_class_id: conductedClass._id,
            student_id,
            category,
            comment: req.body.comments?.[student_id],
            startTime,
            endTime,
            metadata: {
                created: {
                    datetime: now.toISOString(),
                    date: now,
                    user_id: req.admin?.adminId || 'system',
                    ip: req.ip || 'unknown',
                    browser_name: req.headers['user-agent'] || 'unknown'
                }
            }
        }));

        if (absentRecords.length > 0) {
            // Create absent records
            const createdAbsents = await Absent.insertMany(absentRecords);

            // Schedule SMS notifications for each absent student
            const smsPromises = createdAbsents.map(async (absent) => {
                const student = await Registers.findById(absent.student_id)
                    .select('firstName surName mobileNumber')
                    .lean();

                const subject = await mongoose.model('Subject').findById(absent.subject_id)
                    .select('name subjects_abbr')
                    .lean();

                if (student?.mobileNumber) {
                    const content = generateAbsenteeMessage(
                        `${student.firstName} ${student.surName}`,
                        absent.date,
                        [{ name: subject.name, subjects_abbr: subject.subjects_abbr || subject.name }]
                    );

                    const scheduledSMS = new ScheduledSMS({
                        mobileNumber: student.mobileNumber,
                        content: content,
                        scheduledTime: new Date(),
                        status: 'PENDING',
                        metadata: {
                            type: 'ABSENCE_NOTIFICATION',
                            studentId: student._id,
                            date: absent.date,
                            subjectId: absent.subject_id
                        }
                    });
                    return scheduledSMS.save();
                }
            });

            await Promise.all(smsPromises.filter(Boolean));
        }

        const populatedClass = await ConductedClass.findById(conductedClass._id)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name fullName') // Add fullName to population
            .populate('batch_id', 'name');

        res.status(201).json(populatedClass);
    } catch (error) {
        console.error('Error creating conducted class:', error);
        res.status(500).json({
            message: 'Error creating conducted class',
            error: error.message
        });
    }
};

export const getConductedClasses = async (req, res) => {
    console.log('req.admin:', req.admin, 130);
    try {
        const {
            branch_id,
            year_id,
            division_id,
            subject_id,
            batch_id,
            startDate,
            endDate
        } = req.query;

        let conditions = [];

        // Add faculty filter if user is faculty
        if (req.admin.role === 'faculty') {
            conditions.push({ faculty_id: new mongoose.Types.ObjectId(req.admin.adminId) });
        }

        if (branch_id) conditions.push({ branch_id: new mongoose.Types.ObjectId(branch_id) });
        if (year_id) conditions.push({ year_id: new mongoose.Types.ObjectId(year_id) });
        if (division_id) conditions.push({ division_id: new mongoose.Types.ObjectId(division_id) });
        if (subject_id) conditions.push({ subject_id: new mongoose.Types.ObjectId(subject_id) });
        if (batch_id) {
            conditions.push({ batch_id: new mongoose.Types.ObjectId(batch_id) });
        }

        if (startDate && endDate) {
            conditions.push({
                date: {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                }
            });
        }

        conditions.push({ is_deleted: false });

        const query = conditions.length > 0 ? { $and: conditions } : { is_deleted: false };

        const classes = await ConductedClass.find(query)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name fullName') // Add fullName to population
            .populate('batch_id', 'name')
            .populate('allocation_id')
            .sort({ date: -1 });

        res.json(classes);
    } catch (error) {
        console.error('Error fetching conducted classes:', error);
        res.status(500).json({
            message: 'Error fetching conducted classes',
            error: error.message
        });
    }
};

export const updateConductedClass = async (req, res) => {
    try {
        const { id } = req.params;
        const { presentStudentIds, comments, changedFields, proctorNotes } = req.body;

        // Validate the input
        if (!Array.isArray(presentStudentIds)) {
            return res.status(400).json({ message: 'Invalid presentStudentIds format' });
        }

        const conductedClass = await ConductedClass.findById(id);
        if (!conductedClass) {
            return res.status(404).json({ message: 'Conducted class not found' });
        }

        // Get current enrollment count
        const enrolledStudents = await SubjectEnrollment.countDocuments({
            branch_id: conductedClass.branch_id,
            year_id: conductedClass.year_id,
            division_id: conductedClass.division_id,
            subject_id: conductedClass.subject_id,
            ...(conductedClass.batch_id ? { batch_id: conductedClass.batch_id } : {}),
            is_deleted: false
        });

        // Update the present count and maxStudents
        const presentCount = presentStudentIds.length;
        const presentPercentage = (presentCount / enrolledStudents) * 100;

        const updateData = {
            presentCount,
            presentPercentage,
            maxStudents: enrolledStudents, // Update maxStudents to current enrollment
            proctorNotes,
            metadata: {
                ...conductedClass.metadata,
                last_updated: initializeMetadata(req)
            }
        };

        // Update the conducted class
        await ConductedClass.findByIdAndUpdate(id, updateData);

        // Get all enrolled students first
        const allEnrolledStudentIds = await SubjectEnrollment.distinct('student_id', {
            branch_id: conductedClass.branch_id,
            year_id: conductedClass.year_id,
            division_id: conductedClass.division_id,
            subject_id: conductedClass.subject_id,
            ...(conductedClass.batch_id ? { batch_id: conductedClass.batch_id } : {}),
            is_deleted: false
        });

        // Handle absent records
        const absentStudentIds = allEnrolledStudentIds.filter(
            id => !presentStudentIds.includes(id.toString())
        );

        // Delete all existing absent records for this class
        await Absent.updateMany(
            { conducted_class_id: id },
            { 
                is_deleted: true,
                deletion_date: new Date()
            }
        );

        // Create new absent records
        if (absentStudentIds.length > 0) {
            const absentRecords = absentStudentIds.map(studentId => ({
                date: conductedClass.date,
                day: conductedClass.day,
                branch_id: conductedClass.branch_id,
                year_id: conductedClass.year_id,
                division_id: conductedClass.division_id,
                subject_id: conductedClass.subject_id,
                faculty_id: conductedClass.faculty_id,
                batch_id: conductedClass.batch_id,
                allocation_id: conductedClass.allocation_id,
                conducted_class_id: conductedClass._id,
                student_id: studentId,
                category: conductedClass.category,
                comment: comments?.[studentId] || '',
                startTime: conductedClass.startTime,
                endTime: conductedClass.endTime,
                metadata: initializeMetadata(req)
            }));

            await Absent.insertMany(absentRecords);
        }

        // Fetch updated data
        const updatedClass = await ConductedClass.findById(id)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name fullName')
            .populate('batch_id', 'name');

        res.json(updatedClass);
    } catch (error) {
        console.error('Error updating conducted class:', error);
        res.status(500).json({
            message: 'Error updating conducted class',
            error: error.message
        });
    }
};

export const deleteConductedClass = async (req, res) => {
    try {
        const { id } = req.params;
        const conductedClass = await ConductedClass.findOne({ _id: id, is_deleted: false });

        if (!conductedClass) {
            return res.status(404).json({ message: 'Conducted class not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, conductedClass.metadata);

        await ConductedClass.findByIdAndUpdate(id, {
            is_deleted: true,
            is_disabled: true,
            deletion_date: new Date(),
            metadata: updatedMetadata
        });

        // Also delete associated absent records
        await Absent.updateMany(
            { conducted_class_id: id },
            {
                is_deleted: true,
                is_disabled: true,
                deletion_date: new Date(),
                metadata: updateDocumentMetadata(req)
            }
        );

        res.json({ message: 'Conducted class and related records deleted successfully' });
    } catch (error) {
        res.status(500).json({
            message: 'Error deleting conducted class',
            error: error.message
        });
    }
};

export const getAttendanceDetails = async (req, res) => {
    try {
        const { id } = req.params;

        const conductedClass = await ConductedClass.findById(id)
            .populate('branch_id year_id division_id subject_id faculty_id batch_id')
            .lean();

        if (!conductedClass) {
            return res.status(404).json({ message: 'Class not found' });
        }

        const enrolledStudents = await SubjectEnrollment.find({
            branch_id: conductedClass.branch_id._id,
            year_id: conductedClass.year_id._id,
            division_id: conductedClass.division_id._id,
            subject_id: conductedClass.subject_id._id,
            ...(conductedClass.batch_id ? { batch_id: conductedClass.batch_id._id } : {}),
            is_deleted: false
        }).populate('student_id', 'firstName surName rollNumber').lean();

        // Get absent records for this class
        const absentRecords = await Absent.find({
            conducted_class_id: id,
            is_deleted: false
        }).populate('student_id', 'firstName surName rollNumber').lean();

        const absentStudentIds = new Set(absentRecords.map(record => record.student_id._id.toString()));

        const presentStudents = enrolledStudents
            .filter(enrollment => !absentStudentIds.has(enrollment.student_id._id.toString()))
            .map(enrollment => enrollment.student_id);

        const absentStudents = absentRecords.map(record => ({
            ...record.student_id,
            comment: record.comment
        }));

        res.json({
            present: presentStudents,
            absent: absentStudents,
            proctorNotes: conductedClass.proctorNotes
        });

    } catch (error) {
        console.error('Error in getAttendanceDetails:', error);
        res.status(500).json({
            message: 'Error fetching attendance details',
            error: error.message
        });
    }
};

export const getProctorNotes = async (req, res) => {
    try {
        const { fromDate, toDate, userRole, userId, ...filters } = req.query;

        if (!fromDate || !toDate) {
            return res.status(400).json({
                message: 'Date range is required',
                type: 'validation'
            });
        }

        if (!req.admin || !req.admin.adminId) {
            return res.status(401).json({
                message: 'Authentication required',
                type: 'auth'
            });
        }

        let query = {
            date: {
                $gte: new Date(fromDate),
                $lte: new Date(toDate)
            },
            is_deleted: false,
            is_disabled: false
        };
        switch (req.admin.role.toLowerCase()) {
            case 'faculty':
                query.faculty_id = new mongoose.Types.ObjectId(req.admin.adminId);
                if (filters.branch) query.branch_id = new mongoose.Types.ObjectId(filters.branch);
                if (filters.subject) query.subject_id = new mongoose.Types.ObjectId(filters.subject);
                if (filters.division) query.division_id = new mongoose.Types.ObjectId(filters.division);
                if (filters.year) query.year_id = new mongoose.Types.ObjectId(filters.year);
                break;

            case 'student':
                const enrollments = await SubjectEnrollment.find({
                    student_id: new mongoose.Types.ObjectId(req.admin.adminId),
                    is_deleted: false,
                    is_disabled: false

                });

                if (enrollments.length === 0) {
                    return res.json([]);
                }

                query.$or = enrollments.map(enrollment => ({
                    branch_id: enrollment.branch_id,
                    year_id: enrollment.year_id,
                    division_id: enrollment.division_id,
                    subject_id: enrollment.subject_id,
                    ...(enrollment.batch_id && { batch_id: enrollment.batch_id })
                }));
                break;

            case 'admin':
                if (filters.facultyName) query.faculty_id = new mongoose.Types.ObjectId(filters.facultyName);
                if (filters.branch) query.branch_id = new mongoose.Types.ObjectId(filters.branch);
                if (filters.subject) query.subject_id = new mongoose.Types.ObjectId(filters.subject);
                if (filters.division) query.division_id = new mongoose.Types.ObjectId(filters.division);
                if (filters.year) query.year_id = new mongoose.Types.ObjectId(filters.year);
                break;

            default:
                return res.status(403).json({ message: `Invalid role: ${req.admin.role}` });
        }

        console.log('Final Query:', JSON.stringify(query, null, 2));

        const proctorNotes = await ConductedClass.find(query)
            .populate('faculty_id', 'fullName name')
            .populate('subject_id', 'name')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .sort({ date: -1 });

        if (proctorNotes.length === 0) {
            let message = 'No proctor notes found for the selected criteria';
            if (req.admin.role.toLowerCase() === 'faculty') {
                message = 'No classes conducted for the selected criteria';
            }
            return res.status(404).json({
                message: message,
                type: 'not_found'
            });
        }

        console.log('Found notes:', proctorNotes.length);

        res.json(proctorNotes);
    } catch (error) {
        console.error('Error in getProctorNotes:', error);
        res.status(500).json({
            message: 'Error fetching proctor notes',
            error: error.message,
            type: 'server_error'
        });
    }
};