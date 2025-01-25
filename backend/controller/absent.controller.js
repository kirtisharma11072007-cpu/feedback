import Absent from '../models/Absent.model.js';
import { updateDocumentMetadata } from './metadata.controller.js';

export const getAbsentRecords = async (req, res) => {
    try {
        const {
            branch_id,
            year_id,
            division_id,
            subject_id,
            faculty_id,
            batch_id,
            student_id,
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
        if (student_id) query.student_id = student_id;

        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const absentRecords = await Absent.find(query)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('subject_id', 'name')
            .populate('faculty_id', 'name')
            .populate('batch_id', 'name')
            .populate('student_id', 'firstName surName rollNumber')
            .populate('conducted_class_id')
            .populate('allocation_id')
            .sort({ date: -1 });

        res.json(absentRecords);
    } catch (error) {
        res.status(500).json({
            message: 'Error fetching absent records',
            error: error.message
        });
    }
};

export const updateAbsentRecord = async (req, res) => {
    try {
        const { id } = req.params;
        const absentRecord = await Absent.findById(id);

        if (!absentRecord) {
            return res.status(404).json({ message: 'Absent record not found' });
        }

        const updateData = {
            ...req.body,
            metadata: updateDocumentMetadata(req, absentRecord.metadata)
        };

        const updatedRecord = await Absent.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        ).populate('branch_id year_id division_id subject_id faculty_id batch_id student_id conducted_class_id allocation_id');

        res.json(updatedRecord);
    } catch (error) {
        res.status(500).json({
            message: 'Error updating absent record',
            error: error.message
        });
    }
};

export const deleteAbsentRecord = async (req, res) => {
    try {
        const { id } = req.params;
        const absentRecord = await Absent.findById(id);

        if (!absentRecord) {
            return res.status(404).json({ message: 'Absent record not found' });
        }

        await Absent.findByIdAndUpdate(id, {
            is_deleted: true,
            deletion_date: new Date(),
            metadata: updateDocumentMetadata(req, absentRecord.metadata)
        });

        res.json({ message: 'Absent record deleted successfully' });
    } catch (error) {
        res.status(500).json({
            message: 'Error deleting absent record',
            error: error.message
        });
    }
};

export const getAbsentStudentStats = async (req, res) => {
    try {
        const { student_id, startDate, endDate } = req.query;

        const query = {
            student_id,
            is_deleted: false
        };

        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const absentStats = await Absent.aggregate([
            { $match: query },
            {
                $group: {
                    _id: '$subject_id',
                    totalAbsent: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: 'subjects',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'subject'
                }
            },
            { $unwind: '$subject' },
            {
                $project: {
                    subject: '$subject.name',
                    totalAbsent: 1
                }
            }
        ]);

        res.json(absentStats);
    } catch (error) {
        res.status(500).json({
            message: 'Error fetching absent statistics',
            error: error.message
        });
    }
};