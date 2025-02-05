import Absent from '../models/Absent.model.js';
import { updateDocumentMetadata } from './metadata.controller.js';

export const getAbsentRecords = async (req, res) => {
    try {
        const { conducted_class_id } = req.query;

        if (!conducted_class_id) {
            return res.status(400).json({ message: 'conducted_class_id is required' });
        }

        const query = { 
            is_deleted: false,
            conducted_class_id: conducted_class_id 
        };

        const absentRecords = await Absent.find(query)
            .populate('student_id', 'firstName surName rollNumber')
            .lean();

        res.json(absentRecords);
    } catch (error) {
        console.error('Error in getAbsentRecords:', error);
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