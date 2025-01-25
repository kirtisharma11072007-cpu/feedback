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
            endTime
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
            metadata: initializeMetadata(req)
        });

        await conductedClass.save();

        // Get all enrolled students who were absent
        const allEnrolledStudentIds = await SubjectEnrollment.distinct('student_id', {
            branch_id,
            year_id,
            division_id,
            subject_id,
            ...(batch_id ? { batch_id } : { batch_id: null }),
            is_deleted: false
        });

        // Find absent students by filtering out present ones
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
            metadata: initializeMetadata(req)
        }));

        if (absentRecords.length > 0) {
            await Absent.insertMany(absentRecords);
        }

        const populatedClass = await ConductedClass.findById(conductedClass._id)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name')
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
    try {
        const { 
            branch_id, 
            year_id, 
            division_id, 
            subject_id,
            faculty_id,
            batch_id,
            startDate,
            endDate
        } = req.query;

        const query = { is_deleted: false };

        if (branch_id) query.branch_id = branch_id;
        if (year_id) query.year_id = year_id;
        if (division_id) query.division_id = division_id;
        if (subject_id) query.subject_id = subject_id;
        if (faculty_id) query.faculty_id = faculty_id;
        if (batch_id) {
            query.batch_id = batch_id;
        } else {
            query.batch_id = null;
        }

        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const classes = await ConductedClass.find(query)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name')
            .populate('batch_id', 'name')
            .populate('allocation_id')
            .sort({ date: -1 });

        res.json(classes);
    } catch (error) {
        res.status(500).json({
            message: 'Error fetching conducted classes',
            error: error.message
        });
    }
};

export const updateConductedClass = async (req, res) => {
    try {
        const { id } = req.params;
        const conductedClass = await ConductedClass.findById(id);
        
        if (!conductedClass) {
            return res.status(404).json({ message: 'Conducted class not found' });
        }

        const updateData = {
            ...req.body,
            metadata: updateDocumentMetadata(req, conductedClass.metadata)
        };

        const updatedClass = await ConductedClass.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        ).populate('branch_id year_id division_id subject_id faculty_id batch_id allocation_id');

        res.json(updatedClass);
    } catch (error) {
        res.status(500).json({
            message: 'Error updating conducted class',
            error: error.message
        });
    }
};

export const deleteConductedClass = async (req, res) => {
    try {
        const { id } = req.params;
        const conductedClass = await ConductedClass.findById(id);

        if (!conductedClass) {
            return res.status(404).json({ message: 'Conducted class not found' });
        }

        // Mark conducted class as deleted
        await ConductedClass.findByIdAndUpdate(id, {
            is_deleted: true,
            deletion_date: new Date(),
            metadata: updateDocumentMetadata(req, conductedClass.metadata)
        });

        // Mark related absent records as deleted
        await Absent.updateMany(
            { conducted_class_id: id },
            {
                is_deleted: true,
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