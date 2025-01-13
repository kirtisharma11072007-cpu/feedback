import mongoose from 'mongoose';
import Allocation from '../models/Allocation.model.js';

export const createAllocation = async (req, res) => {
    console.log('Received data:', req.body);
    try {
        const { subject_id, subject_name, register_id, batch_id, branch_id, division_id, year_id } = req.body;

        const requiredFields = { subject_id, subject_name, register_id, batch_id, branch_id, division_id, year_id };
        const missingFields = Object.entries(requiredFields)
            .filter(([_, value]) => !value)
            .map(([key]) => key);

        if (missingFields.length > 0) {
            return res.status(400).json({
                message: `Missing required fields: ${missingFields.join(', ')}`,
                receivedData: req.body,
            });
        }

        const objectIdFields = { subject_id, register_id, batch_id, branch_id, division_id, year_id };
        for (const [field, value] of Object.entries(objectIdFields)) {
            if (!mongoose.Types.ObjectId.isValid(value)) {
                return res.status(400).json({
                    message: `Invalid ${field} format`,
                    receivedValue: value,
                });
            }
        }

        const allocation = new Allocation({
            subject_id,
            subject_name,
            register_id,
            batch_id,
            branch_id,
            division_id,
            year_id,
        });

        await allocation.save();
        res.status(201).json({ message: 'Allocation created successfully', allocation });
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({
            message: 'Error creating allocation',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        });
    }
};

export const getAllocations = async (req, res) => {
    try {
        const allocations = await Allocation.find()
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate('register_id', 'name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name');

        res.status(200).json(allocations);
    } catch (err) {
        console.error('Error fetching allocations:', err);
        res.status(500).json({ error: 'Error fetching allocations: ' + err.message });
    }
};

export const getAllocationById = async (req, res) => {
    try {
        const allocation = await Allocation.findById(req.params.id)
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate('register_id', 'name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name');

        if (!allocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        res.status(200).json(allocation);
    } catch (err) {
        console.error('Error fetching allocation:', err);
        res.status(500).json({ error: 'Error fetching allocation: ' + err.message });
    }
};

export const updateAllocation = async (req, res) => {
    try {
        const { subject_id, subject_name, register_id, batch_id, branch_id, division_id, year_id } = req.body;

        const requiredFields = { subject_id, subject_name, register_id, batch_id, branch_id, division_id, year_id };
        const missingFields = Object.entries(requiredFields)
            .filter(([_, value]) => !value)
            .map(([key]) => key);

        if (missingFields.length > 0) {
            return res.status(400).json({
                message: `Missing required fields: ${missingFields.join(', ')}`,
                receivedData: req.body,
            });
        }

        const objectIdFields = { subject_id, register_id, batch_id, branch_id, division_id, year_id };
        for (const [field, value] of Object.entries(objectIdFields)) {
            if (!mongoose.Types.ObjectId.isValid(value)) {
                return res.status(400).json({
                    message: `Invalid ${field} format`,
                    receivedValue: value,
                });
            }
        }

        const updatedAllocation = await Allocation.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        ).populate('branch_id subject_id register_id batch_id division_id year_id');

        if (!updatedAllocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        res.status(200).json(updatedAllocation);
    } catch (err) {
        console.error('Error updating allocation:', err);
        res.status(500).json({
            message: 'Error updating allocation',
            error: err.message,
        });
    }
};

export const deleteAllocation = async (req, res) => {
    try {
        const allocation = await Allocation.findByIdAndDelete(req.params.id);
        if (!allocation) return res.status(404).json({ message: 'Allocation not found' });

        res.status(204).json({ message: 'Allocation deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Error deleting allocation: ' + err.message });
    }
};
