import mongoose from 'mongoose';
import ConductedClass from '../models/ConductedClass.model.js';
import Absent from '../models/Absent.model.js';
import SubjectEnrollment from '../models/SubjectEnrollment.model.js';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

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
            proctorNotes // Add this field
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

        const metadata = {
            created: {
                date: new Date(),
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
            proctorNotes, // Add proctor notes to the model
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
                    date: new Date(),
                    user_id: req.admin?.adminId || 'system',
                    ip: req.ip || 'unknown',
                    browser_name: req.headers['user-agent'] || 'unknown'
                }
            }
        }));

        if (absentRecords.length > 0) {
            await Absent.insertMany(absentRecords);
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

        // Fetch current conducted class and validate it exists
        const conductedClass = await ConductedClass.findById(id);
        if (!conductedClass) {
            return res.status(404).json({ message: 'Conducted class not found' });
        }

        const allEnrolledStudentIds = await SubjectEnrollment.distinct('student_id', {
            branch_id: conductedClass.branch_id,
            year_id: conductedClass.year_id,
            division_id: conductedClass.division_id,
            subject_id: conductedClass.subject_id,
            ...(conductedClass.batch_id ? { batch_id: conductedClass.batch_id } : {}),
            is_deleted: false
        });

        // Calculate present count and percentage only if attendance was changed
        let updateData = {};

        const hasAttendanceChanges = Object.values(changedFields).some(fields => fields.attendance);
        if (hasAttendanceChanges) {
            const presentCount = presentStudentIds.length;
            const presentPercentage = (presentCount / conductedClass.maxStudents) * 100;
            updateData = {
                presentCount,
                presentPercentage,
                metadata: {
                    ...conductedClass.metadata,
                    last_updated: initializeMetadata(req)
                }
            };
        }

        // Add proctorNotes to updateData if they exist
        if (proctorNotes) {
            updateData = {
                ...updateData,
                proctorNotes,
                metadata: {
                    ...conductedClass.metadata,
                    last_updated: initializeMetadata(req)
                }
            };
        }

        // Update conducted class if there are changes
        if (Object.keys(updateData).length > 0) {
            await ConductedClass.findByIdAndUpdate(id, updateData);
        }

        const currentlyAbsentStudentIds = allEnrolledStudentIds.filter(
            id => !presentStudentIds.includes(id.toString())
        );

        const existingAbsentRecords = await Absent.find({
            conducted_class_id: id,
            is_deleted: { $in: [true, false] }
        });

        for (const studentId of allEnrolledStudentIds) {
            const studentChanges = changedFields[studentId];
            if (!studentChanges) continue; // Skip if no changes for this student

            const isCurrentlyAbsent = currentlyAbsentStudentIds.includes(studentId);
            const existingRecord = existingAbsentRecords.find(
                record => record.student_id.toString() === studentId.toString()
            );

            if (isCurrentlyAbsent) {
                if (existingRecord) {
                    if (existingRecord.is_deleted || existingRecord.is_disabled) {
                        await Absent.findByIdAndUpdate(existingRecord._id, {
                            is_deleted: false,
                            is_disabled: false,
                            deletion_date: null,
                            ...(studentChanges.comment ? { comment: comments[studentId] } : {}),
                            metadata: updateDocumentMetadata(req, existingRecord.metadata)
                        });
                    } else if (studentChanges.comment) {
                        await Absent.findByIdAndUpdate(existingRecord._id, {
                            comment: comments[studentId],
                            metadata: updateDocumentMetadata(req, existingRecord.metadata)
                        });
                    }
                } else {
                    await Absent.create({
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
                        comment: comments[studentId],
                        startTime: conductedClass.startTime,
                        endTime: conductedClass.endTime,
                        metadata: initializeMetadata(req)
                    });
                }
            } else if (existingRecord && !existingRecord.is_deleted && studentChanges.attendance) {
                await Absent.findByIdAndUpdate(existingRecord._id, {
                    is_deleted: true,
                    is_disabled: true,
                    deletion_date: new Date(),
                    metadata: updateDocumentMetadata(req, existingRecord.metadata)
                });
            }
        }

        const populatedClass = await ConductedClass.findById(id)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name fullName') // Add fullName to population
            .populate('batch_id', 'name');

        res.json(populatedClass);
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