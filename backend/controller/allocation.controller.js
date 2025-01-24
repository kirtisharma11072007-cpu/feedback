import mongoose from 'mongoose';
import Allocation from '../models/Allocation.model.js';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createAllocation = async (req, res) => {
    try {
        if (!req.admin?.adminId) {
            return res.status(401).json({ message: 'User ID is required for metadata' });
        }

        if (!req.body.register_ids) {
            return res.status(400).json({ message: 'Teacher must be assigned' });
        }

        const metadata = initializeMetadata(req);
        const allocation = new Allocation({
            ...req.body,
            register_ids: new mongoose.Types.ObjectId(req.body.register_ids),
            metadata,
            is_disabled: false,
            is_deleted: false
        });

        await allocation.save();
        
        const populatedAllocation = await Allocation.findById(allocation._id)
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate('register_ids', 'name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name')
            .lean();

        res.status(201).json(populatedAllocation);
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({
            message: 'Error creating allocation',
            error: error.message
        });
    }
};

export const getAllocations = async (req, res) => {
    try {
        const { branch_id, year_id, division_id, register_ids, day } = req.query;
        
        // Build the query object
        let query = { is_deleted: false };
        
        // Add conditions if parameters are provided
        const conditions = [];
        if (branch_id) conditions.push({ branch_id: new mongoose.Types.ObjectId(branch_id) });
        if (year_id) conditions.push({ year_id: new mongoose.Types.ObjectId(year_id) });
        if (division_id) conditions.push({ division_id: new mongoose.Types.ObjectId(division_id) });
        if (register_ids) conditions.push({ register_ids: new mongoose.Types.ObjectId(register_ids) });
        if (day) conditions.push({ day: day });

        // Add $and operator if there are conditions
        if (conditions.length > 0) {
            query.$and = conditions;
        }

        const allocations = await Allocation.find(query)
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate({
                path: 'register_ids',
                select: 'name',
                match: { is_deleted: { $ne: true } }
            })
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name')
            .lean();

        const validAllocations = allocations.filter(allocation => 
            allocation.register_ids != null
        );

        res.status(200).json(validAllocations);
    } catch (err) {
        console.error('Error fetching allocations:', err);
        res.status(500).json({ 
            message: 'Error fetching allocations',
            error: err.message 
        });
    }
};

export const getAllocationById = async (req, res) => {
    try {
        const allocation = await Allocation.findOne({ 
            _id: req.params.id,
            is_deleted: false 
        })
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate('register_ids', 'name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name')
            .lean();

        if (!allocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        res.status(200).json(allocation);
    } catch (err) {
        console.error('Error fetching allocation:', err);
        res.status(500).json({ 
            message: 'Error fetching allocation',
            error: err.message 
        });
    }
};

export const updateAllocation = async (req, res) => {
    try {
        const oldAllocation = await Allocation.findOne({ 
            _id: req.params.id, 
            is_deleted: false 
        });

        if (!oldAllocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        // Format the data properly before update
        const updateData = {
            branch_id: req.body.branch_id,
            subject_id: req.body.subject_id,
            register_ids: new mongoose.Types.ObjectId(req.body.register_ids),
            subject_name: req.body.subject_name,
            category: req.body.category,
            batch_id: req.body.batch_id || null, // Handle empty string
            division_id: req.body.division_id,
            year_id: req.body.year_id,
            day: req.body.day || null,
            startTime: req.body.startTime ? {
                hours: parseInt(req.body.startTime.hours),
                minutes: parseInt(req.body.startTime.minutes)
            } : null,
            endTime: req.body.endTime ? {
                hours: parseInt(req.body.endTime.hours),
                minutes: parseInt(req.body.endTime.minutes)
            } : null,
            maxClasses: req.body.maxClasses ? parseInt(req.body.maxClasses) : null,
            hall: req.body.hall || null,
            metadata: updateDocumentMetadata(req, oldAllocation.metadata)
        };

        // Remove undefined or empty string values
        Object.keys(updateData).forEach(key => 
            (updateData[key] === '' || updateData[key] === undefined) && delete updateData[key]
        );

        const updatedAllocation = await Allocation.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        )
        .populate('branch_id', 'name')
        .populate('subject_id', 'name')
        .populate('register_ids', 'name')
        .populate('batch_id', 'name')
        .populate('division_id', 'name')
        .populate('year_id', 'name');

        res.status(200).json(updatedAllocation);
    } catch (err) {
        console.error('Error updating allocation:', err);
        res.status(500).json({
            message: 'Error updating allocation',
            error: err.message
        });
    }
};

export const deleteAllocation = async (req, res) => {
    try {
        const allocation = await Allocation.findOne({ 
            _id: req.params.id, 
            is_deleted: false 
        });

        if (!allocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, allocation.metadata);

        await Allocation.findByIdAndUpdate(req.params.id, {
            is_deleted: true, 
            deletion_date: new Date(),
            metadata: updatedMetadata
        });

        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
