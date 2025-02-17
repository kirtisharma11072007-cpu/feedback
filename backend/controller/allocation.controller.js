import mongoose from 'mongoose';
import Allocation from '../models/Allocation.model.js';
import Registers from '../models/Registers.model.js'; // Add this import
import Subject from '../models/Subject.model.js'; // Add this import
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createAllocation = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.body.register_ids)) {
            return res.status(400).json({ 
                message: 'Invalid faculty ID format',
                details: { field: 'register_ids', value: req.body.register_ids }
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.body.branch_id)) {
            return res.status(400).json({ 
                message: 'Invalid branch ID format',
                details: { field: 'branch_id', value: req.body.branch_id }
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.body.subject_id)) {
            return res.status(400).json({ 
                message: 'Invalid subject ID format',
                details: { field: 'subject_id', value: req.body.subject_id }
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.body.division_id)) {
            return res.status(400).json({ 
                message: 'Invalid division ID format',
                details: { field: 'division_id', value: req.body.division_id }
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.body.year_id)) {
            return res.status(400).json({ 
                message: 'Invalid year ID format',
                details: { field: 'year_id', value: req.body.year_id }
            });
        }

        if (req.body.batch_id && !mongoose.Types.ObjectId.isValid(req.body.batch_id)) {
            return res.status(400).json({ 
                message: 'Invalid batch ID format',
                details: { field: 'batch_id', value: req.body.batch_id }
            });
        }

        if (!req.admin?.adminId) {
            return res.status(401).json({ 
                message: 'User ID is required for metadata',
                details: { field: 'admin' }
            });
        }

        const metadata = initializeMetadata(req);

        // Get subject name from database to ensure consistency
        const subject = await Subject.findById(req.body.subject_id);
        if (!subject) {
            return res.status(404).json({ 
                message: 'Subject not found',
                details: { field: 'subject_id', value: req.body.subject_id }
            });
        }

        const allocation = new Allocation({
            ...req.body,
            subject_name: subject.name, // Use subject name from database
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
        console.error('Server error in createAllocation:', error);
        
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Validation Error',
                details: Object.keys(error.errors).map(key => ({
                    field: key,
                    message: error.errors[key].message
                }))
            });
        }

        if (error.code === 11000) {
            return res.status(400).json({
                message: 'Duplicate entry found',
                details: {
                    field: Object.keys(error.keyPattern)[0],
                    value: error.keyValue[Object.keys(error.keyPattern)[0]]
                }
            });
        }

        // Handle other errors
        res.status(500).json({
            message: 'Error creating allocation',
            error: error.message,
            details: error.stack
        });
    }
};

export const getAllocations = async (req, res) => {
    try {
        if (!req.admin) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const { branch_id, year_id, division_id, register_ids, day } = req.query;
        const userRole = req.admin.role?.toLowerCase();
        const userId = req.admin.adminId;
        
        let query = { is_deleted: false };
        
        // Apply filters based on role
        if (userRole === 'faculty') {
            query.register_ids = userId;
        } else if (userRole === 'student') {
            try {
                const student = await Registers.findById(userId)
                    .populate('branch_id')
                    .populate('year_id')
                    .populate('division_id')
                    .populate('batch_id')
                    .lean();
                
                if (!student) {
                    return res.status(404).json({ message: 'Student not found' });
                }

                query = {
                    ...query,
                    branch_id: student.branch_id?._id,
                    year_id: student.year_id?._id,
                    division_id: student.division_id?._id,
                };

                if (student.batch_id) {
                    query.$or = [
                        { category: 'Theory' },
                        { 
                            $and: [
                                { category: 'Practical' },
                                { 
                                    $or: [
                                        { batch_id: student.batch_id._id },
                                        { batch_id: { $exists: false } },
                                        { batch_id: null }
                                    ]
                                }
                            ]
                        }
                    ];
                }

                if (!query.branch_id || !query.year_id || !query.division_id) {
                    console.warn('Student missing required academic details:', userId);
                    return res.status(200).json([]); 
                }
            } catch (error) {
                console.error('Error finding student:', error);
                return res.status(500).json({ 
                    message: 'Error fetching student details',
                    error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
                });
            }
        }
        
        if (userRole === 'admin') {
            if (branch_id) query.branch_id = new mongoose.Types.ObjectId(branch_id);
            if (year_id) query.year_id = new mongoose.Types.ObjectId(year_id);
            if (division_id) query.division_id = new mongoose.Types.ObjectId(division_id);
            if (register_ids) query.register_ids = new mongoose.Types.ObjectId(register_ids);
            if (day) query.day = day;
        }

        const allocations = await Allocation.find(query)
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate('register_ids', 'firstName surName fullName name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name')
            .lean();

        // Process faculty names consistently
        const processedAllocations = allocations.map(allocation => {
            const faculty = allocation.register_ids;
            let facultyName = '-';
            
            if (faculty) {
                if (faculty.fullName) {
                    facultyName = faculty.fullName;
                } else if (faculty.firstName || faculty.surName) {
                    facultyName = `${faculty.firstName || ''} ${faculty.surName || ''}`.trim();
                } else if (faculty.name) {
                    facultyName = faculty.name;
                }
            }

            return {
                ...allocation,
                register_ids: { ...faculty, displayName: facultyName }
            };
        });

        res.status(200).json(processedAllocations);
    } catch (err) {
        console.error('Error in getAllocations:', err);
        res.status(500).json({
            message: 'Error fetching allocations',
            error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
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
            is_disabled: true,
            deletion_date: new Date(),
            metadata: updatedMetadata
        });

        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


